# Sophia browser walkthrough
 
> **后续用户修订：** 以下为首次接入时的历史方案。新版采用高处俯看的环绕视角，不再使用第一视角；路面箭头移动，滚轮／双指缩放；打卡入口在建筑上方；地图小模型按钮仅写「进入」。以主工作流的索菲亚试点说明为准。

> For inline execution: write a failing browser test first, then verify the same path on Chrome with an Android viewport.

**Goal:** Select Sophia on the existing map, click the miniature, look around at eye height, and keep separately stored check-in photos for the outside and inside.

**Scope:** Android Chrome and desktop browser; no app, publication, sign-in, cloud storage, or edits to other locations. Preserve map layout, navigation and tour playback.

## Slices

1. **Map to exterior.** Add a separate accessible “进入索菲亚教堂 3D 场景” action over the selected miniature. Open the scene over the map and restore focus and the camera on close. No photos or auto-open on the map.
2. **Exterior to interior.** Load the two exact supplied GLBs on demand. Start at eye height, track 360° drag and short constrained first-person movement, and preserve an accessible door button in addition to the world-space door hotspot. Use continuously falling snow outside, with reduced-motion and graphics-failure fallbacks.
3. **Check-in.** Anchor a button at a roadside station outside and a designated point inside. Reuse the existing IndexedDB check-in with separate room keys and the prior outdoor key, no count cap, and bounded gallery rendering. Expose actionable file/quota errors and retain originals on the phone.
4. **Verify.** Chrome Android viewport + mouse/keyboard browser tests for map flow, real model loading, look and walk, both door entries, multi-file photo persistence, back/close and unavailable models. Run unit tests, browser suite and build, then inspect renders. Keep install/start instructions local (no publication).
