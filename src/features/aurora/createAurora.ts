import { fragmentShader, vertexShader } from './aurora.glsl'

export interface AuroraFrame {
  time: number
  pointer: readonly [number, number]
  intensity: number
}

export interface Aurora {
  resize(width: number, height: number): void
  render(frame: AuroraFrame): void
  dispose(): void
}

function compile(gl: WebGL2RenderingContext, type: GLenum, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('Unable to create shader')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`Aurora shader failed to compile: ${log ?? 'unknown error'}`)
  }
  return shader
}

function link(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram()
  const vs = compile(gl, gl.VERTEX_SHADER, vertexShader)
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentShader)
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`Aurora program failed to link: ${gl.getProgramInfoLog(program) ?? ''}`)
  }
  return program
}

/** Minimal WebGL2 renderer for the aurora. Returns `null` whenever it cannot run. */
export function createAurora(canvas: HTMLCanvasElement): Aurora | null {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
  })
  if (!gl || gl.isContextLost()) return null

  let program: WebGLProgram
  try {
    program = link(gl)
  } catch (error) {
    // Decorative only: report it and let the CSS gradient fallback show.
    console.warn(error)
    return null
  }
  gl.useProgram(program)

  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 'aPosition')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  const uniforms = {
    resolution: gl.getUniformLocation(program, 'uResolution'),
    time: gl.getUniformLocation(program, 'uTime'),
    pointer: gl.getUniformLocation(program, 'uPointer'),
    intensity: gl.getUniformLocation(program, 'uIntensity'),
  }

  return {
    resize(width, height) {
      canvas.width = Math.max(1, Math.round(width))
      canvas.height = Math.max(1, Math.round(height))
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uniforms.resolution, canvas.width, canvas.height)
    },
    render({ time, pointer, intensity }) {
      gl.uniform1f(uniforms.time, time)
      gl.uniform2f(uniforms.pointer, pointer[0], pointer[1])
      gl.uniform1f(uniforms.intensity, intensity)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      // No loseContext(): a canvas keeps one context for life, and React may remount onto it.
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}
