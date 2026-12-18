import * as THREE from 'three'

// Use the scan's mip chain as a small optical diffusion kernel. This keeps
// the LiDAR points distinct and blends only some of the light into the air.
export function lens(renderer: THREE.WebGLRenderer) {
  const image = new THREE.WebGLRenderTarget(2, 2, {
    depthBuffer: false,
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
  })
  const material = new THREE.ShaderMaterial({
    uniforms: {
      scanMap: { value: image.texture },
      stepSize: { value: new THREE.Vector2() },
      density: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      uniform sampler2D scanMap;
      uniform vec2 stepSize;
      uniform float density;
      varying vec2 vUv;
      vec3 scatter(float mip) {
        vec2 a=stepSize*exp2(mip-1.);
        vec2 b=vec2(a.x,-a.y);
        return (textureLod(scanMap,vUv+a,mip).rgb + textureLod(scanMap,vUv-a,mip).rgb +
          textureLod(scanMap,vUv+b,mip).rgb + textureLod(scanMap,vUv-b,mip).rgb)*.25;
      }
      void main(){
        vec3 pixel=texture2D(scanMap,vUv).rgb;
        vec3 light=scatter(1.6+density)*.32+scatter(3.6+density)*.36+scatter(5.5+density)*.30;
        vec3 col=pixel*.92+light;
        col=col/(vec3(1.)+max(vec3(0.),col-.75)*.53);
        gl_FragColor=vec4(col,1.);
      }`,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
  const view = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const screen = new THREE.Scene()
  screen.add(quad)
  return {
    resize() {
      const { width, height } = renderer.domElement
      image.setSize(width, height)
      material.uniforms.stepSize.value.set(1 / width, 1 / height)
      material.uniforms.density.value = Math.log2(renderer.getPixelRatio())
    },
    draw(world: THREE.Scene, camera: THREE.Camera) {
      renderer.setRenderTarget(image)
      renderer.render(world, camera)
      const points = renderer.info.render.points
      renderer.setRenderTarget(null)
      renderer.render(screen, view)
      return points
    },
    dispose() {
      image.dispose()
      material.dispose()
      quad.geometry.dispose()
    },
  }
}
