/* Drawing kit: one shared toon material with procedural surface patterns, a mesh builder
 * that merges everything static into a few draw calls, the sky, and the ink/halftone pass. */
(function () {
  'use strict';
  const T3 = THREE, R = window.R = {};
  const NOISE = `
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;
  R.NOISE = NOISE;

  // ---------- material ----------
  const g = new T3.DataTexture(new Uint8Array([70, 70, 150, 150, 215, 255, 255, 255]), 8, 1, T3.RedFormat);
  g.minFilter = g.magFilter = T3.NearestFilter; g.needsUpdate = true;
  R.uni = { uWin: { value: 1.6 } };
  R.P = { none: 0, brick: 1, cobble: 2, plank: 3, tile: 4, plaster: 5, stone: 6, metal: 7, person: 8, glow: 9 };
  function toon(opts) {
    const m = new T3.MeshToonMaterial(Object.assign({ vertexColors: true, gradientMap: g }, opts || {}));
    m.onBeforeCompile = s => {
      s.uniforms.uWin = R.uni.uWin;
      s.vertexShader = 'attribute float aP;varying float vP;varying vec3 vL;varying vec3 vN2;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=aP;vL=position;vN2=normal;');
      s.fragmentShader = `uniform float uWin;varying float vP;varying vec3 vL;varying vec3 vN2;${NOISE}
      float ln(float d,float w,float aa){return 1.-smoothstep(w,w+aa,d);}
      vec3 paint(vec3 c,vec3 p,vec3 N,float P){
        if(P>8.5)return c;
        vec3 n=abs(N);vec2 u=n.y>.6?p.xz:(n.x>n.z?p.zy:p.xy);
        float aa=max(fwidth(u.x),fwidth(u.y))*1.4;float fade=1.-smoothstep(.05,.22,aa);
        c*=.78+.44*fbm(u*.55+3.);
        c*=1.+(.16*vn(vec2(u.x*1.3+u.y*.7,u.y*8.))-.08)*fade;
        if(P<.5||P>7.5||fade<=0.)return c;
        vec3 o=c;float id=0.,l=0.;
        if(P<1.5){vec2 q=u/vec2(.52,.21);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);id=h21(floor(q));vec2 e=min(f,1.-f)*vec2(.52,.21);l=ln(min(e.x,e.y),.008,aa);c*=.84+.34*id;l*=step(.35,vn(u*1.1)+.15);}
        else if(P<2.5){vec2 q=u/vec2(.62,.44);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;id=h21(floor(q));l=smoothstep(.40,.5,length(pow(abs(f),vec2(1.8)))*1.75);c*=.84+.32*id;}
        else if(P<3.5){vec2 q=n.y>.6?u.yx:u;float b=q.y/.27;id=h21(vec2(floor(b),3.));float x=q.x/2.1+id*7.;vec2 f=vec2(fract(x),fract(b));l=max(ln(min(f.y,1.-f.y)*.27,.007,aa),ln(min(f.x,1.-f.x)*2.1,.008,aa));c*=.82+.34*id;c*=.92+.16*vn(vec2(q.x*2.,q.y*30.));}
        else if(P<4.5){vec2 q=u/vec2(.38,.30);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);id=h21(floor(q));float s=length(vec2(f.x-.5,(f.y)*.75))-.5;l=ln(abs(s)*.36,.012,aa);c*=.80+.36*id;}
        else if(P<5.5){float k=vn(u*.9+7.);float e=smoothstep(.70,.72,k);vec2 q=u/vec2(.52,.21);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);vec2 w=min(f,1.-f)*vec2(.52,.21);c=mix(c,c*vec3(.72,.55,.48),e);l=e*ln(min(w.x,w.y),.01,aa)+ln(abs(k-.71)*.5,.004,aa);}
        else if(P<6.5){vec2 q=u/vec2(1.15,.55);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q);id=h21(floor(q));vec2 e=min(f,1.-f)*vec2(1.15,.55);l=ln(min(e.x,e.y),.012,aa);c*=.86+.28*id;}
        else {c*=.86+.3*vn(vec2(u.x*5.,u.y*.6));}
        c=mix(c,c*.34,clamp(l,0.,1.));
        return mix(o,c,fade);
      }
      ` + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=paint(diffuseColor.rgb,vL,vN2,vP);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(vP>8.5)totalEmissiveRadiance+=diffuseColor.rgb*uWin;else if(vP>7.5)totalEmissiveRadiance+=diffuseColor.rgb*.34;');
    };
    return m;
  }
  R.mat = toon({ side: T3.DoubleSide });
  R.toon = toon;

  // ---------- mesh builder ----------
  const M = new T3.Matrix4(), Q = new T3.Quaternion(), EU = new T3.Euler(), V = new T3.Vector3(), S1 = new T3.Vector3(1, 1, 1), col = new T3.Color();
  class Kit {
    constructor() { this.p = []; this.n = []; this.c = []; this.a = []; }
    geo(geo, x, y, z, color, pat, rx, ry, rz, sc) {
      const G = geo.index ? geo.toNonIndexed() : geo; EU.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(EU);
      M.compose(V.set(x, y, z), Q, sc ? new T3.Vector3(...sc) : S1); G.applyMatrix4(M);
      const P = G.attributes.position.array, N = G.attributes.normal.array; col.set(color);
      for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
      for (let i = 0; i < P.length / 3; i++) { this.c.push(col.r, col.g, col.b); this.a.push(R.P[pat] || 0); }
      G.dispose(); if (G !== geo) geo.dispose(); return this;
    }
    // centre x,z ; y is the BOTTOM, which is how you think when stacking things
    box(w, h, d, x, y, z, color, pat, rx, ry, rz) { return this.geo(new T3.BoxGeometry(w, h, d), x, y + h / 2, z, color, pat, rx, ry, rz); }
    cyl(r0, r1, h, x, y, z, color, pat, seg, rx, ry, rz) { return this.geo(new T3.CylinderGeometry(r1, r0, h, seg || 10), x, y + h / 2, z, color, pat, rx, ry, rz); }
    ball(r, x, y, z, color, pat, sx, sy, sz) { return this.geo(new T3.SphereGeometry(r, 12, 9), x, y, z, color, pat, 0, 0, 0, [sx || 1, sy || 1, sz || 1]); }
    lathe(pts, x, y, z, color, pat, seg) { return this.geo(new T3.LatheGeometry(pts.map(p => new T3.Vector2(p[0], p[1])), seg || 14), x, y, z, color, pat); }
    torus(r, t, x, y, z, color, pat, rx, ry, rz, arc) { return this.geo(new T3.TorusGeometry(r, t, 6, 22, arc || Math.PI * 2), x, y, z, color, pat, rx, ry, rz); }
    // gable roof, ridge along x (or z)
    gable(w, h, d, x, y, z, color, pat, alongZ, over) {
      const o = over ?? .25, W = w / 2 + o, D2 = d / 2 + o, g = new T3.BufferGeometry();
      const v = alongZ ? [[-W, 0, D2], [0, h, D2], [0, h, -D2], [-W, 0, -D2], [W, 0, D2], [W, 0, -D2]] : [[-W, 0, D2], [-W, h, 0], [W, h, 0], [W, 0, D2], [-W, 0, -D2], [W, 0, -D2]];
      const f = alongZ ? [[0, 1, 2], [0, 2, 3], [4, 5, 2], [4, 2, 1], [0, 4, 1], [3, 2, 5]] : [[0, 3, 2], [0, 2, 1], [5, 4, 1], [5, 1, 2], [0, 1, 4], [3, 5, 2]];
      const P = []; f.forEach(t => t.forEach(i => P.push(...v[i])));
      g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
      return this.geo(g, x, y, z, color, pat);
    }
    rope(x0, y0, z0, x1, y1, z1, r, color) {
      const a = new T3.Vector3(x0, y0, z0), b = new T3.Vector3(x1, y1, z1), d = b.clone().sub(a), L = d.length();
      const e = new T3.Euler().setFromQuaternion(new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), d.normalize()));
      return this.geo(new T3.CylinderGeometry(r, r, L, 5), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, color, 'none', e.x, e.y, e.z);
    }
    build(o) {
      const g = new T3.BufferGeometry();
      g.setAttribute('position', new T3.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new T3.Float32BufferAttribute(this.c, 3)); g.setAttribute('aP', new T3.Float32BufferAttribute(this.a, 1));
      const m = new T3.Mesh(g, (o && o.mat) || R.mat); m.castShadow = !(o && o.noCast); m.receiveShadow = !(o && o.noRecv); return m;
    }
  }
  R.Kit = Kit;

  // ---------- glow sprites (never inked) ----------
  const gt = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), a = x.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(.18, 'rgba(255,255,255,.62)'); a.addColorStop(.45, 'rgba(255,255,255,.17)'); a.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = a; x.fillRect(0, 0, 128, 128); return new T3.CanvasTexture(c); })();
  R.glow = (color, size, op) => { const s = new T3.Sprite(new T3.SpriteMaterial({ map: gt, color, blending: T3.AdditiveBlending, depthWrite: false, transparent: true, opacity: op ?? .8, fog: false })); s.scale.setScalar(size); s.layers.set(1); return s; };

  // ---------- sky ----------
  R.makeSky = () => {
    const u = { uT: { value: 0 }, uA: { value: new T3.Color() }, uB: { value: new T3.Color() }, uC: { value: new T3.Color() }, uCl: { value: new T3.Color() }, uSun: { value: new T3.Vector2(.5, .5) }, uSunC: { value: new T3.Color() }, uAsp: { value: 1.7 }, uCam: { value: new T3.Vector2() }, uCloud: { value: .5 } };
    const m = new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({ uniforms: u, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying vec2 v;uniform float uT,uAsp,uCloud;uniform vec3 uA,uB,uC,uCl,uSunC;uniform vec2 uSun,uCam;${NOISE}
      void main(){vec2 p=vec2(v.x*uAsp,v.y)+uCam;float y=v.y+uCam.y*.6;
        float q=y+(.05*vn(p*3.)-.025);vec3 c=mix(uC,uB,smoothstep(.22,.55,q));c=mix(c,uA,smoothstep(.5,1.05,q));
        vec2 d=(v-uSun)*vec2(uAsp,1.);float r=length(d);c+=uSunC*(.55*exp(-r*3.2)+.25*exp(-r*1.1));
        float a=atan(d.y,d.x);float ray=smoothstep(.52,.75,vn(vec2(a*7.+uT*.035,2.)))*exp(-r*1.5);c+=uSunC*ray*.28;
        vec2 w=p*vec2(1.5,3.4)+vec2(uT*.018,0.);float f=fbm(w+1.3*fbm(w*1.4+uT*.012));
        float e1=smoothstep(uCloud,uCloud+.015,f),e2=smoothstep(uCloud+.09,uCloud+.105,f);
        vec3 lit=mix(uCl,uCl+uSunC*.6,exp(-r*1.6));c=mix(c,lit,e1*.62);c=mix(c,mix(uCl*.72,uA,.25),e2*.6);
        gl_FragColor=vec4(c,1.);}` }));
    m.frustumCulled = false; m.renderOrder = -10; m.layers.set(1); m.userData.u = u; return m;
  };

  // ---------- post: ink, halftone, grade ----------
  R.makePost = renderer => {
    const opt = { type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter };
    const A = new T3.WebGLRenderTarget(4, 4, Object.assign({ samples: 4 }, opt)), N = new T3.WebGLRenderTarget(4, 4, { minFilter: T3.NearestFilter, magFilter: T3.NearestFilter });
    N.depthTexture = new T3.DepthTexture(4, 4); N.depthTexture.type = T3.UnsignedIntType;
    const u = { tC: { value: A.texture }, tN: { value: N.texture }, tD: { value: N.depthTexture }, uPx: { value: new T3.Vector2() }, uNF: { value: new T3.Vector2(.5, 400) }, uInk: { value: new T3.Color('#120b1c') }, uBoil: { value: 0 }, uHood: { value: 0 }, uRew: { value: 0 }, uLamp: { value: new T3.Vector2(.5, .5) }, uAsp: { value: 1.7 }, uFade: { value: 0 }, uScale: { value: 1 }, uTime: { value: 0 }, uTint: { value: new T3.Color('#fff') } };
    const quad = new T3.Mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform sampler2D tC,tN,tD;uniform vec2 uPx,uNF,uLamp;uniform vec3 uInk,uTint;uniform float uBoil,uHood,uRew,uAsp,uFade,uScale,uTime;${NOISE}
      float dz(vec2 p){float d=texture2D(tD,p).x;return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
      vec3 nm(vec2 p){return texture2D(tN,p).xyz*2.-1.;}
      float edge(vec2 p,float w){vec2 o=uPx*w;float d=dz(p);
        float a=dz(p+vec2(o.x,0.)),b=dz(p-vec2(o.x,0.)),c=dz(p+vec2(0.,o.y)),e=dz(p-vec2(0.,o.y));
        float dd=max(abs(a+b-2.*d),abs(c+e-2.*d))/d;vec3 n=nm(p);
        float nn=1.-min(min(dot(n,nm(p+vec2(o.x,0.))),dot(n,nm(p-vec2(o.x,0.)))),min(dot(n,nm(p+vec2(0.,o.y))),dot(n,nm(p-vec2(0.,o.y)))));
        float near=1.-smoothstep(22.,70.,d);
        return max(smoothstep(.012,.035,dd)*(1.-.55*smoothstep(40.,170.,d)),smoothstep(.18,.5,nn)*near*.85);}
      void main(){vec2 p=v;
        p.x+=uRew*.0022*sin(p.y*90.+uTime*30.)*step(.6,vn(vec2(p.y*22.,floor(uTime*14.))));
        vec2 wob=(vec2(vn(p*vec2(uAsp,1.)*95.+uBoil),vn(p*vec2(uAsp,1.)*95.+31.+uBoil))-.5)*uPx*2.1*uScale;
        vec3 c=texture2D(tC,p).rgb;
        if(uRew>.01){vec2 k=(p-.5)*uRew*.006;c.r=texture2D(tC,p+k).r;c.b=texture2D(tC,p-k).b;}
        float e=.5*(edge(p+wob,1.05*uScale)+edge(p+wob+uPx*.6,1.25*uScale));
        c*=uTint;
        float L=dot(c,vec3(.3,.59,.11));
        mat2 ro=mat2(.866,-.5,.5,.866);vec2 g=ro*(v/uPx)/(4.6*uScale);float dt=length(fract(g)-.5);
        float s=clamp((.34-sqrt(max(L,0.)))/.34,0.,1.);c*=1.-.30*smoothstep(.02,-.02,dt-.52*s)*step(.02,s);
        float hi=smoothstep(.62,1.,L);c+=.06*hi*smoothstep(.02,-.02,dt-.34);
        c=mix(c,uInk,clamp(e,0.,1.)*.93);
        vec2 q=(v-uLamp)*vec2(uAsp,1.);float r=length(q);
        vec3 dark=vec3(dot(c,vec3(.3,.6,.1)))*vec3(.36,.50,.86)*.95;c=mix(c,dark*(.35+.9*exp(-r*r*7.)),uHood);
        c=mix(c,c*vec3(.84,.96,1.16)+vec3(.0,.008,.02),uRew);
        float vg=length((v-.5)*vec2(1.05,1.));c*=1.-.62*smoothstep(.42,.88,vg);
        c*=.965+.07*vn(v/uPx*.6);
        c=c/(1.+max(c-.75,0.)*.55);
        c=mix(c,uInk*.6,uFade);
        gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}` }));
    quad.frustumCulled = false; const sc = new T3.Scene(); sc.add(quad); const cam = new T3.Camera(), nmat = new T3.MeshNormalMaterial({ side: T3.DoubleSide });
    return {
      u, size(w, h, dpr) { const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); A.setSize(W, H); N.setSize(W, H); u.uPx.value.set(1 / W, 1 / H); u.uAsp.value = w / h; u.uScale.value = Math.max(.75, H / 1000); },
      draw(scene, camera) {
        u.uNF.value.set(camera.near, camera.far);
        camera.layers.set(0); scene.overrideMaterial = nmat; const sh = renderer.shadowMap.autoUpdate, fg = scene.fog; renderer.shadowMap.autoUpdate = false; scene.fog = null;
        renderer.setClearColor(0x8080ff, 1); renderer.setRenderTarget(N); renderer.clear(); renderer.render(scene, camera);
        scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = sh; scene.fog = fg; camera.layers.enable(1);
        renderer.setRenderTarget(A); renderer.clear(); renderer.render(scene, camera);
        renderer.setRenderTarget(null); renderer.render(sc, cam);
      }
    };
  };
})();
