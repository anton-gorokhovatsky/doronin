// Promoted current-day gallery. Existing day-two routing owns the five editions.
const layoutUrl = new URL('./current-day-layout.js', import.meta.url);
layoutUrl.search = new URL(import.meta.url).search;
const {default:variant, layoutPhotoRowGallery, layoutPublishedGallery} = await import(layoutUrl.href);
const params=new URLSearchParams(location.search);
for (const section of document.querySelectorAll('[data-current-day]')) {
  section.dataset.labVariant=variant.id;
  function syncLanguageLinks(){
    if(section.hasAttribute('data-published-stage'))return;
    for(const link of document.querySelectorAll('a[data-language-switch]')){
      const target=new URL(link.href);
      for(const key of ['frame','release','theme','text','codexQa']){
        if(new URL(location.href).searchParams.has(key))target.searchParams.set(key,new URL(location.href).searchParams.get(key));
      }
      target.hash=location.hash;
      link.href=target.href;
    }
  }
  syncLanguageLinks();
  const config=JSON.parse(section.querySelector('[data-lab-config], #lab-config').textContent);
  const canvas=section.querySelector('.lab-canvas');
  const controls=section.querySelector('.lab-controls');
  const currentText=section.querySelector('.lab-current');
  const frames=[...canvas.querySelectorAll('.lab-frame')];
  const published = section.hasAttribute('data-published-stage');
  const photoRow = section.dataset.storyLayout === 'photo-row';
  const fullSequenceRatios = frames.map(frame => Number(frame.dataset.ratio));
  const count=section.querySelector('.lab-count');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced=()=>motionPreference.matches||document.documentElement.dataset.reduceMotion==='true';
  const normalized=index=>(index%frames.length+frames.length)%frames.length;
  const requestedFrame = Number(params.get('frame'));
  let current = Number.isInteger(requestedFrame) && requestedFrame > 0 ? normalized(requestedFrame - 1) : 0;
  let layoutSpec;
  let visualOrder=[];
  let lastSize='';
  let scheduled;
  let dragging;
  let suppressDragClick = false;
  const hiddenCaptionTracks = new WeakSet();
  const openPhoto = bindPhotoViewer(section.querySelector('.lab-viewer'), frames, {
    reduced,
    loading: config.text.loading,
    restore(photo, index) {
      if (!canvas.clientWidth) return;
      if (current !== index) select(index, { keyboard: true });
      photo.focus({ preventScroll: true });
      const bounds = photo.getBoundingClientRect();
      if (bounds.top < 0 || bounds.bottom > innerHeight) {
        photo.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }
    },
  });

  function pauseVideos(except){for(const video of canvas.querySelectorAll('video'))if(video!==except)video.pause();}

  function syncCaptionVisibility(video, isCurrent) {
    for (const track of Array.from(video.textTracks)) {
      if (track.kind !== 'captions' && track.kind !== 'subtitles') continue;
      if (isCurrent) {
        if (hiddenCaptionTracks.delete(track)) track.mode = 'showing';
      } else if (track.mode === 'showing') {
        hiddenCaptionTracks.add(track);
        track.mode = 'hidden';
      }
    }
  }

  function animatePublishedFrames(previous, style) {
    const canvasRect = canvas.getBoundingClientRect();
    const duration = Number.parseFloat(style.getPropertyValue('--duration-feedback')) || 180;
    const enter = { duration, easing: style.getPropertyValue('--ease-enter').trim() || 'ease-out' };
    const move = { duration, easing: style.getPropertyValue('--ease-move').trim() || 'ease-in-out' };
    const exit = { duration, easing: style.getPropertyValue('--ease-exit').trim() || 'ease-in', fill: 'forwards' };

    for (const frame of frames) {
      if (frame.hidden) continue;
      const before = previous.get(frame);
      const position = layoutSpec.positions[Number(frame.dataset.slot)];
      if (!before) {
        frame.animate({ opacity: [0, 1] }, enter);
        continue;
      }

      const { rect, opacity } = before;
      const from = `translate(${rect.left - canvasRect.left}px,${rect.top - canvasRect.top}px)`;
      if (!position) {
        frame.style.width = `${rect.width}px`;
        frame.style.height = `${rect.height}px`;
        frame.style.transform = from;
        frame.style.zIndex = '0';
        const leaving = frame.animate({ opacity: [opacity, 0] }, exit);
        leaving.onfinish = () => {
          if (frame.dataset.slot !== '-1' || !frame.getAnimations().includes(leaving)) return;
          frame.hidden = true;
          leaving.cancel();
        };
        continue;
      }

      // Start from the painted frame, including an interrupted move or a drag offset.
      frame.animate([
        { transform: `${from} scale(${rect.width / position.width},${rect.height / position.height})`, opacity },
        { transform: `${frame.style.transform} scale(1,1)`, opacity: 1 },
      ], move);
    }
  }

  function arrange({animate=false,instant=false}={}){
    const width = canvas.clientWidth;
    if (!width) return;
    const controlsFocus=controls.contains(document.activeElement)?document.activeElement:null;
    const motion = animate && !instant && !reduced();
    const old = new Map(motion ? frames.filter(frame => !frame.hidden).map(frame => [frame, {
      rect: frame.getBoundingClientRect(), slot: frame.dataset.slot, opacity: getComputedStyle(frame).opacity,
    }]) : []);
    section.dataset.layoutReady='true';
    const style = getComputedStyle(canvas);
    const gap = parseFloat(style.columnGap) || parseFloat(style.gap) || 12;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const orderedFrames = [...frames.slice(current), ...frames.slice(0, current)];
    const photoLayout = photoRow ? layoutPhotoRowGallery({
      width, viewportHeight: innerHeight, gap, rem,
      ratios: orderedFrames.map(frame => Number(frame.dataset.ratio)),
    }) : null;
    visualOrder = orderedFrames.slice(0, photoLayout?.positions.length ?? 3);
    const visible=new Set(visualOrder);
    for(const frame of frames){
      frame.getAnimations().forEach(animation => animation.cancel());
      const slot=visualOrder.indexOf(frame);
      frame.hidden = slot < 0 && !(published && old.has(frame));
      if (published) {
        frame.inert = slot < 0;
        frame.style.translate = '';
      }
      frame.dataset.slot=slot;
      frame.dataset.current=String(slot===0);
      frame.querySelector('.lab-select').hidden=slot===0||slot<0;
      const media=frame.querySelector('.lab-photo,video');
      media.inert=slot!==0;
      if (media.tagName === 'VIDEO') {
        syncCaptionVisibility(media, slot === 0);
        media.controls = slot === 0;
        if (slot !== 0) media.pause();
      }
    }
    // Reorder the same nodes, so keyboard order follows the visible sequence.
    const existingOrder=[...canvas.children].filter(frame=>visible.has(frame));
    if(existingOrder.some((frame,index)=>frame!==visualOrder[index]))for(const frame of visualOrder)canvas.append(frame);
    section.dataset.queueCompact=String(variant.id==='queue'&&canvas.clientWidth<36*rem);
    const controlsHeight=Math.max(44,controls.getBoundingClientRect().height);
    const sectionInset=canvas.getBoundingClientRect().top-section.getBoundingClientRect().top;
    const menuBottom=document.querySelector('.menu-toggle')?.getBoundingClientRect().bottom||0;
    const controlsGap=parseFloat(getComputedStyle(controls).marginBlockStart)||0;
    const availableHeight=Math.max(220,innerHeight-sectionInset-menuBottom-2*gap-controlsHeight-controlsGap);
    const layoutInput={width:canvas.clientWidth,viewportWidth:innerWidth,viewportHeight:innerHeight,ratios:visualOrder.map(frame=>Number(frame.dataset.ratio)),fullSequenceRatios,gap,rem,controlsHeight,currentTextHeight:0,availableHeight};
    layoutSpec = photoLayout ?? (published ? layoutPublishedGallery(layoutInput) : variant.layout(layoutInput));
    if (currentText && layoutSpec.currentText) {
      // The source width changes with its native format. Measure the actual
      // copy at the available width before giving the lower pair its positions.
      for(let pass=0;pass<3 && layoutSpec.currentText;pass++){
        currentText.style.left=`${layoutSpec.currentText.x}px`;
        currentText.style.width=`${layoutSpec.currentText.measureWidth}px`;
        layoutInput.currentTextHeight=currentText.getBoundingClientRect().height;
        layoutSpec=variant.layout(layoutInput);
      }
    }
    section.dataset.queueCompact=String(variant.id==='queue'&&!layoutSpec.currentText);
    // If the narrowest native source needs two rows, retain those rows for
    // the whole sequence. A wider 3:4 selection must not collapse the panel
    // and move the keyboard command or the document below it.
    const minimumWidth = layoutSpec.height * Math.min(...fullSequenceRatios);
    controls.style.setProperty('--gallery-controls-width', `${minimumWidth}px`);
    const commandWidth=controls.querySelector('.lab-arrows').getBoundingClientRect().width;
    const controlsPairGap=parseFloat(getComputedStyle(controls).columnGap)||0;
    const controlsNeeded=count.getBoundingClientRect().width+commandWidth+controlsPairGap;
    section.dataset.controlsStacked=String(published ? controlsNeeded > canvas.clientWidth : controlsNeeded > minimumWidth);
    const controlWidth = published ? Math.min(canvas.clientWidth, Math.max(controlsNeeded + 1, rem * 12)) : layoutSpec.controls.width;
    controls.style.width = `${controlWidth}px`;
    const measuredControlsHeight=Math.max(44,controls.getBoundingClientRect().height);
    if(!published && Math.abs(measuredControlsHeight-layoutInput.controlsHeight)>.5)layoutSpec=variant.layout({...layoutInput,controlsHeight:measuredControlsHeight,availableHeight:availableHeight-(measuredControlsHeight-controlsHeight)});
    if(layoutSpec.currentText){
      currentText.style.left=`${layoutSpec.currentText.x}px`;
      currentText.style.width=`${layoutSpec.currentText.width}px`;
    }
    canvas.style.height=`${layoutSpec.height}px`;
    for(const [slot,frame] of visualOrder.entries()){
      const p=layoutSpec.positions[slot];
      if(!p||![p.x,p.y,p.width,p.height].every(Number.isFinite))throw new Error(`Invalid ${variant.id} layout`);
      frame.style.width=`${p.width}px`;
      frame.style.height=`${p.height}px`;
      frame.style.transform=`translate(${p.x}px,${p.y}px)`;
      frame.style.zIndex=String(published ? visualOrder.length - slot : slot===0?3:2-slot);
      if(motion && !published){
        if(variant.id==='queue' && slot===0){
          frame.querySelector('.lab-photo,video').animate([{opacity:.35},{opacity:1}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});
          continue;
        }
        const before=old.get(frame);
        const now=frame.getBoundingClientRect();
        const shiftedOut=before?.slot==='0'&&slot===visualOrder.length-1;
        if(before&&!shiftedOut&&before.rect.width&&before.rect.height){
          const dx=before.rect.left-now.left,dy=before.rect.top-now.top;
          frame.animate([
            {transform:`translate(${p.x+dx}px,${p.y+dy}px) scale(${before.rect.width/now.width},${before.rect.height/now.height})`},
            {transform:`translate(${p.x}px,${p.y}px) scale(1,1)`}
          ],{duration:480,easing:getComputedStyle(section).getPropertyValue('--ease-move').trim()||'cubic-bezier(.65,0,.35,1)'});
        }else{
          frame.animate([{opacity:0},{opacity:1}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});
        }
      }
    }
    controls.style.width = `${published ? controlWidth : layoutSpec.controls.width}px`;
    const floatingControls=Number.isFinite(layoutSpec.controls.y);
    controls.style.position=floatingControls?'absolute':'';
    controls.style.top=floatingControls?`${layoutSpec.controls.y}px`:'';
    controls.style.left=floatingControls?`${layoutSpec.controls.x}px`:'';
    controls.style.marginBlockStart=floatingControls?'0':'';
    controls.style.marginInlineStart=floatingControls?'0':`${layoutSpec.controls.x}px`;
    if(floatingControls){
      if(controls.parentElement!==canvas||controls.nextElementSibling!==(visualOrder[1]||null))canvas.insertBefore(controls,visualOrder[1]||null);
    }else if(controls.parentElement!==canvas.parentElement||controls.previousElementSibling!==canvas)canvas.after(controls);
    if (published && motion) animatePublishedFrames(old, style);
    if(controlsFocus&&document.activeElement!==controlsFocus)controlsFocus.focus({preventScroll:true});
    count.innerHTML=`<strong>${String(current+1).padStart(2,'0')}</strong><span> / </span><span>${String(frames.length).padStart(2,'0')}</span>`;
    section.dataset.selected=String(current+1);
    section.dataset.layoutReady='true';
    lastSize=`${canvas.clientWidth}:${innerWidth}:${innerHeight}:${rem}`;
  }
  function select(index,{keyboard=false}={}){
    current=normalized(index);
    pauseVideos();
    arrange({animate:true,instant:keyboard});
    const url=new URL(location);url.searchParams.set('frame',current+1);history.replaceState(history.state,'',url);
    syncLanguageLinks();
  }
  function schedule(){
    cancelAnimationFrame(scheduled);
    scheduled=requestAnimationFrame(()=>{
      const rem=parseFloat(getComputedStyle(document.documentElement).fontSize)||16;
      if(lastSize!==`${canvas.clientWidth}:${innerWidth}:${innerHeight}:${rem}`)arrange();
    });
  }

  section.querySelector('[data-lab-prev]').addEventListener('click',event=>select(current-1,{keyboard:event.detail===0}));
  section.querySelector('[data-lab-next]').addEventListener('click',event=>select(current+1,{keyboard:event.detail===0}));
  canvas.addEventListener('click',event=>{
    if (suppressDragClick && event.detail !== 0) {
      suppressDragClick = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const choose=event.target.closest('[data-select]');
    if(choose){
      const keyboard=event.detail===0;
      select(Number(choose.dataset.select),{keyboard});
      if(keyboard)visualOrder[0].querySelector('.lab-photo,video').focus({preventScroll:true});
      return;
    }
    const photo=event.target.closest('.lab-photo');
    if(photo && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey){
      event.preventDefault();
      pauseVideos();
      openPhoto(photo);
    }
  });
  canvas.addEventListener('keydown',event=>{
    if(event.target.closest('video'))return;
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault();event.stopPropagation();
      const wasPhoto=event.target.closest('.lab-photo');
      select(current+(event.key==='ArrowRight'?1:-1),{keyboard:true});
      if(wasPhoto)visualOrder[0].querySelector('.lab-photo,video').focus({preventScroll:true});
    }
  });
  canvas.addEventListener('pointerdown',event=>{
    if (event.button !== 0) return;
    // A new press is deliberate. Only a click emitted by the swipe itself is ignored.
    suppressDragClick = false;
    if(event.target.closest('video,button'))return;
    dragging={id:event.pointerId,x:event.clientX,y:event.clientY,dx:0,horizontal:false};
  });
  canvas.addEventListener('pointermove',event=>{
    if(!dragging||dragging.id!==event.pointerId)return;
    dragging.dx=event.clientX-dragging.x;
    if(Math.abs(dragging.dx)>10&&Math.abs(dragging.dx)>Math.abs(event.clientY-dragging.y)*1.2){
      dragging.horizontal=true;
      if(!canvas.hasPointerCapture(event.pointerId))canvas.setPointerCapture(event.pointerId);
    }
    if(dragging.horizontal){
      event.preventDefault();
      const offset=Math.max(-70,Math.min(70,dragging.dx*.25));
      if (published) {
        if (!reduced()) {
          for (const frame of visualOrder) frame.style.translate = `${offset}px`;
        }
        return;
      }
      for(const [slot,frame]of visualOrder.entries()){
        frame.getAnimations().forEach(animation=>animation.cancel());
        const p=layoutSpec.positions[slot];frame.style.transform=`translate(${p.x+offset}px,${p.y}px)`;
      }
    }
  },{passive:false});
  function endDrag(event){
    if(!dragging||dragging.id!==event.pointerId)return;
    const state=dragging;dragging=null;
    if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
    if(state.horizontal){
      suppressDragClick = true;
      select(current+(Math.abs(state.dx)>40?(state.dx<0?1:-1):0));
    }
  }
  canvas.addEventListener('pointerup',endDrag);
  canvas.addEventListener('pointercancel',event=>{
    if(dragging?.id!==event.pointerId)return;
    const animate = published && dragging.horizontal;
    dragging=null;
    arrange({animate});
  });
  canvas.querySelectorAll('img').forEach(img=>img.draggable=false);

  for(const frame of frames){
    const media=frame.querySelector('video,img');
    if (media.tagName === 'VIDEO') {
      const defaultTrack = media.querySelector('track[default]')?.track;
      let defaultTrackWasShowing = defaultTrack?.mode === 'showing';
      media.textTracks.addEventListener('change', () => {
        if (defaultTrack?.mode === 'showing') defaultTrackWasShowing = true;
        if (frame.dataset.current !== 'true') syncCaptionVisibility(media, false);
      });
      if (defaultTrack) {
        // Some mobile players leave a default caption track off on first playback.
        const enableDefaultCaptions = () => {
          if (frame.dataset.current !== 'true') return;
          if (!defaultTrackWasShowing && defaultTrack.mode === 'disabled') defaultTrack.mode = 'showing';
          media.removeEventListener('play', enableDefaultCaptions);
        };
        media.addEventListener('play', enableDefaultCaptions);
      }
    }
    const error=frame.querySelector('.lab-error');
    const message=error.querySelector('p');
    const retry=frame.querySelector('[data-retry]');
    const failed = () => {
      error.hidden = false;
      message.textContent = config.text.failed;
      retry.removeAttribute('aria-disabled');
    };
    const loaded = () => {
      const restoreFocus = document.activeElement === retry && retry.matches(':focus-visible');
      error.hidden = true;
      message.textContent = config.text.failed;
      retry.removeAttribute('aria-disabled');
      if (restoreFocus && frame.dataset.current === 'true') {
        frame.querySelector('.lab-photo,video').focus({preventScroll:true});
      }
    };
    media.addEventListener('error',failed);
    media.addEventListener(media.tagName==='VIDEO'?'loadeddata':'load',loaded);
    // The initial request can fail before this module and its listeners arrive.
    if(media.tagName==='IMG'&&media.complete&&media.currentSrc){if(media.naturalWidth)loaded();else failed();}
    else if(media.tagName==='VIDEO'&&media.error)failed();
    retry.addEventListener('click',()=>{
      if (retry.hasAttribute('aria-disabled')) return;
      retry.setAttribute('aria-disabled', 'true');
      message.textContent = config.text.loading;
      if (media.tagName === 'VIDEO') {
        media.load();
        media.play().catch(playError => {
          if (playError.name !== 'AbortError') failed();
        });
      } else {
        media.src=media.src;
      }
    });
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseVideos();});
  new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)pauseVideos();},{threshold:0}).observe(canvas);
  new MutationObserver(()=>{if(document.body.className.includes('menu-open')||document.documentElement.className.includes('menu-open'))pauseVideos();}).observe(document.body,{attributes:true,attributeFilter:['class']});
  new ResizeObserver(schedule).observe(canvas);
  addEventListener('resize',schedule);
  section.addEventListener('current-day:restore',()=>{arrange();syncLanguageLinks();});
  section.addEventListener('current-day:pause',()=>pauseVideos());
  for(const menu of document.querySelectorAll('.nav-shell'))menu.addEventListener('toggle',()=>{if(menu.open)pauseVideos();});
  addEventListener('hashchange',syncLanguageLinks);
  document.fonts?.ready.then(()=>arrange());
  arrange();
}

function bindPhotoViewer(dialog, frames, { reduced, loading, restore }) {
  const photos = frames.flatMap((frame, index) => {
    const link = frame.querySelector('.lab-photo');
    return link ? [{ link, index }] : [];
  });
  if (!photos.length) return;

  const stage = dialog.querySelector('.lab-viewer__stage');
  const feedback = dialog.querySelector('.lab-viewer__feedback');
  const status = feedback.querySelector('[data-lab-viewer-status]');
  const retry = feedback.querySelector('[data-lab-viewer-retry]');
  const close = dialog.querySelector('[data-lab-close]');
  const position = dialog.querySelector('[data-lab-viewer-index]');
  let image = stage.querySelector('img');
  let selection = 0;
  let photoRequest = 0;
  let gesture;

  function makeImage(src, alt) {
    const photo = new Image();
    photo.alt = alt;
    photo.draggable = false;
    photo.decoding = 'async';
    photo.src = src;
    return photo;
  }

  function showPhoto(index) {
    selection = (index + photos.length) % photos.length;
    position.textContent = String(selection + 1).padStart(2, '0');
    const request = ++photoRequest;
    const { link } = photos[selection];
    const thumbnail = link.querySelector('img');
    const preview = thumbnail.currentSrc || thumbnail.src;
    feedback.hidden = true;
    retry.hidden = true;
    if (image.src === link.href && image.naturalWidth) return;

    // Replace the old frame before requesting the new original. The counter
    // and alt text always belong to the photograph being loaded.
    const original = makeImage(link.href, thumbnail.alt);
    const standIn = preview === link.href ? original : makeImage(preview, thumbnail.alt);
    image.replaceWith(standIn);
    image = standIn;
    const loadingTimer = setTimeout(() => {
      if (!dialog.open || request !== photoRequest) return;
      status.textContent = loading;
      feedback.hidden = false;
    }, 180);

    function finish() {
      clearTimeout(loadingTimer);
      if (!dialog.open || request !== photoRequest) return;
      if (original.naturalWidth) {
        if (image !== original) {
          original.style.translate = image.style.translate;
          image.replaceWith(original);
          image = original;
        }
        feedback.hidden = true;
      } else {
        status.textContent = status.dataset.error;
        feedback.hidden = false;
        retry.hidden = false;
      }
    }
    original.decode().then(finish, finish);
  }

  dialog.querySelector('[data-lab-viewer-prev]').addEventListener('click', () => showPhoto(selection - 1));
  dialog.querySelector('[data-lab-viewer-next]').addEventListener('click', () => showPhoto(selection + 1));
  retry.addEventListener('click', () => {
    close.focus({ preventScroll: true });
    showPhoto(selection);
  });
  dialog.addEventListener('keydown', event => {
    if (photos.length < 2 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const destinations = { ArrowLeft: selection - 1, ArrowRight: selection + 1, Home: 0, End: photos.length - 1 };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    showPhoto(destinations[event.key]);
  });

  function resetGesture() {
    gesture = null;
    image.style.translate = '';
  }

  stage.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return resetGesture();
    if (photos.length < 2 || event.button !== 0) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    stage.setPointerCapture(event.pointerId);
  });
  stage.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId || reduced()) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    image.style.translate = Math.abs(dx) > Math.abs(dy) * 1.5 ? `${Math.max(-64, Math.min(64, dx * .25))}px` : '';
  });
  stage.addEventListener('pointerup', event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    resetGesture();
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) showPhoto(selection + (dx < 0 ? 1 : -1));
  });
  for (const event of ['pointercancel', 'lostpointercapture']) {
    stage.addEventListener(event, ({ pointerId }) => {
      if (gesture?.id === pointerId) resetGesture();
    });
  }

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    photoRequest += 1;
    resetGesture();
    const { link, index } = photos[selection];
    restore(link, index);
  });

  return photo => {
    dialog.showModal();
    showPhoto(photos.findIndex(({ link }) => link === photo));
    close.focus({ preventScroll: true });
  };
}

let lastPlayedVoice;
for (const voice of document.querySelectorAll('[data-ride-voice]')) {
  const audio = voice.querySelector('audio');
  const player = voice.querySelector('[data-voice-player]');
  const toggle = player.querySelector('[data-voice-toggle]');
  const seek = player.querySelector('[data-voice-seek]');
  const elapsed = player.querySelector('[data-voice-time]');
  const durationText = player.querySelector('[data-voice-duration]');
  const feedback = voice.querySelector('[data-voice-feedback]');
  const captions = voice.querySelector('.ride-voice__captions');
  const playLabel = toggle.getAttribute('aria-label');
  const initialDuration = Number(seek.max);
  const cues = [...captions.querySelectorAll('[data-cue-start]')].map(element => ({
    element, start: Number(element.dataset.cueStart), end: Number(element.dataset.cueEnd),
  }));
  let active = cues[0];
  let loadFailed = false;

  function formatTime(seconds) {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  }

  function syncPosition() {
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : initialDuration;
    const time = audio.currentTime;
    seek.max = duration;
    seek.value = time;
    seek.style.setProperty('--voice-position', `${Math.min(1, time / duration) * 100}%`);
    elapsed.textContent = formatTime(time);
    durationText.textContent = formatTime(duration);
    seek.setAttribute('aria-valuetext', `${elapsed.textContent} ${seek.dataset.timeOf} ${durationText.textContent}`);

    const atEnd = audio.ended && time >= duration - .1;
    const next = atEnd ? cues.at(-1) : cues.find(cue => cue.start <= time && time < cue.end);
    if (next === active) return;
    active?.element.removeAttribute('data-cue-active');
    next?.element.setAttribute('data-cue-active', '');
    active = next;
  }

  function syncButton() {
    const playing = !audio.paused && !audio.ended;
    toggle.dataset.playing = String(playing);
    toggle.setAttribute('aria-label', playing ? toggle.dataset.pauseLabel : playLabel);
  }

  function showFeedback(state) {
    feedback.textContent = feedback.dataset[state] ?? '';
    feedback.hidden = !state;
  }

  function showLoadFailure() {
    loadFailed = true;
    audio.pause();
    syncButton();
    captions.hidden = true;
    showFeedback('error');
  }

  toggle.addEventListener('click', () => {
    if (!audio.paused) {
      audio.pause();
    } else {
      if (loadFailed) {
        loadFailed = false;
        audio.load();
      }
      showFeedback('loading');
      audio.play().catch(error => {
        if (error.name !== 'AbortError') showLoadFailure();
      });
    }
    syncButton();
  });
  seek.addEventListener('input', () => {
    audio.currentTime = seek.valueAsNumber;
    if (!loadFailed) captions.hidden = false;
    syncPosition();
  });
  for (const event of ['durationchange', 'timeupdate', 'seeking', 'seeked', 'ended']) {
    audio.addEventListener(event, syncPosition);
  }
  audio.addEventListener('play', () => {
    if (lastPlayedVoice !== audio) lastPlayedVoice?.pause();
    lastPlayedVoice = audio;
    syncButton();
  });
  audio.addEventListener('pause', () => {
    syncButton();
    if (!loadFailed) showFeedback();
  });
  audio.addEventListener('ended', syncButton);
  audio.addEventListener('playing', () => {
    showFeedback();
    captions.hidden = false;
  });
  audio.addEventListener('waiting', () => {
    if (!audio.paused) showFeedback('loading');
  });
  audio.addEventListener('error', showLoadFailure, true);

  const archive = voice.closest('details[data-linked-disclosure]');
  archive?.addEventListener('toggle', () => {
    if (!archive.open) audio.pause();
  });

  syncPosition();
  player.hidden = false;
  audio.hidden = true;
  audio.controls = false;
}
