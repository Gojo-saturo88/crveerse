/**
 * Detects WebGL availability and whether the GPU renderer is software-emulated
 * (SwiftShader, llvmpipe, WARP) purely to tune rendering cost safely.
 */
export function probeWebGLCapabilities(): {
  supported: boolean;
  isSoftwareGl: boolean;
} {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }
    const webgl = gl as WebGLRenderingContext;
    const ext = webgl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : webgl.RENDERER;
    const gpu = String(webgl.getParameter(param) || '');
    const lose = webgl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}
