export default function bridge() {
  const raster = /\.(?:jpe?g|png|webp|gif|bmp|avif)$/i
  function supported(source) {
    if (source?.path) return raster.test(source.path)
    return /^(?:blob:|data:image\/(?:png|jpeg|webp|gif|bmp|avif);base64,)/i.test(source?.url ?? '')
  }
  async function load(ctx, sessionId, source, signal) {
    if (!supported(source) || source.sessionId !== sessionId) throw new Error('source')
    let blob
    if (source.path) {
      const result = await ctx.remote.workspaceFiles.readBytes(sessionId, source.path, {}, signal)
      if (!result.ok) throw new Error('read')
      blob = new Blob([new Uint8Array(result.value.data)])
    } else {
      const response = await fetch(source.url, { signal })
      if (!response.ok) throw new Error('read')
      blob = await response.blob()
    }
    signal.throwIfAborted()
    if (blob.size > 32 * 1024 * 1024) throw new Error('size')
    const bitmap = await createImageBitmap(blob)
    if (signal.aborted || bitmap.width * bitmap.height > 32_000_000) {
      bitmap.close()
      throw new Error('size')
    }
    return bitmap
  }

  // DSH 0.3.0-rc.1 exposes attachment allocation on the concrete controller
  // only. Keep all version-sensitive access here and fail before editing.
  function prepare(ctx, sessionId, signal) {
    const binding = ctx.sessions.binding(sessionId)
    const owner = ctx.get('conversation')
    if (!binding || !owner?.createDrafts || !owner.releaseDraftAttachments || !owner.input?.requestDraftInitialization) {
      throw new Error('unsupported')
    }
    const input = owner.input.for(binding.ctx)
    const initial = input.state.getSnapshot()
    function guard() {
      if (signal.aborted || ctx.sidebarRight.mounted.getSnapshot() !== sessionId ||
          ctx.sessions.binding(sessionId) !== binding || ctx.get('conversation') !== owner) throw new Error('stale')
      const now = input.state.getSnapshot()
      if (now.phase !== 'plain' || !input.canInsertReferences()) throw new Error('busy')
      if (now.draftRev !== initial.draftRev || now.attachmentIds.length !== initial.attachmentIds.length ||
          now.attachmentIds.some((id,i) => initial.attachmentIds[i] !== id)) throw new Error('stale')
    }
    guard()
    return (file, prompt) => {
      guard()
      const ordinary = binding.session.getSnapshot().subagent === null
      const drafts = owner.createDrafts(sessionId, [file], ordinary)
      let attached = false, committed = false
      try {
        if (drafts.length !== 1 || drafts[0].kind !== 'image') throw new Error('unsupported')
        const ids = drafts.map(d => d.id)
        attached = input.addAttachments(ids)
        if (!attached) throw new Error('busy')
        const result = owner.input.requestDraftInitialization(binding, { prompt, whenDraftExists: 'append' })
        if (result !== 'applied') throw new Error('busy')
        committed = true
      } finally {
        if (!committed) {
          if (attached) input.removeAttachment(drafts[0].id)
          owner.releaseDraftAttachments(drafts)
        }
      }
    }
  }
  return { supported, load, prepare }
}
