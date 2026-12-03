// One common lower edge for three full originals. The current-day text owns
// the space over the pair; no photograph is fitted into a foreign matte.
export default {
  id: 'queue',
  name: 'Кадр и очередь',
  layout({width, ratios, gap, rem, currentTextHeight = 0, availableHeight = Infinity, fullSequenceRatios = ratios}) {
    const available = Math.max(0, Number(width) || 0);
    const unit = Math.max(1, Number(rem) || 16);
    const space = Math.max(0, Number(gap) || unit * .75);
    const sources = ratios.slice(0,3).map(ratio => Number.isFinite(ratio) && ratio > 0 ? ratio : 9/16);
    if (!available || !sources.length) return {height:0,positions:[],controls:{x:0,width:0}};
    const mainRatio = sources[0];
    const widest = Math.max(...fullSequenceRatios);
    const mixedOrientation = widest > 1 && Math.min(...fullSequenceRatios) < 1;

    if (mixedOrientation && available >= 36 * unit && sources.length > 1) {
      const contentWidth = available - space * (sources.length - 1);
      // A wide original leaves room for the same ride summary and lower pair.
      // Scale the companion images to that space, preserving their full frames.
      const companionRatios = sources.slice(1).reduce((sum, ratio) => sum + ratio, 0);
      const headroom = currentTextHeight + space;
      const height = mainRatio > 1
        ? Math.min(availableHeight, contentWidth * .72 / mainRatio)
        : (contentWidth + companionRatios * headroom) / (mainRatio + companionRatios);
      const mainWidth = height * mainRatio;
      const measureWidth = available - mainWidth - space;
      const previewHeight = Math.min((contentWidth - mainWidth) / companionRatios, height - headroom);
      if (previewHeight >= 3 * unit) {
        const positions = [{x: 0, y: 0, width: mainWidth, height}];
        let left = mainWidth + space;
        for (const ratio of sources.slice(1)) {
          const width = previewHeight * ratio;
          positions.push({x: left, y: height - previewHeight, width, height: previewHeight});
          left += width + space;
        }
        return {
          height, positions, controls: {x: 0, width: mainWidth},
          currentText: {x: mainWidth + space, width: available - mainWidth - space, measureWidth},
        };
      }
    }

    if (!mixedOrientation && available >= 36 * unit && sources.length > 1) {
      const contentWidth = available - space * (sources.length - 1);
      const narrowest = Math.min(...sources);
      const ratioSum = sources.reduce((sum,ratio)=>sum+ratio,0);
      // A portrait plus two 70%-height portraits sets the scale. The text's
      // measured height must fit above either ordering of the next pair.
      const baseHeight = contentWidth / ((9/16) * 2.4);
      const required = (contentWidth + (ratioSum-narrowest) * (currentTextHeight + space)) / ratioSum;
      const height = Math.max(required,Math.min(baseHeight,availableHeight));
      const mainWidth = height * mainRatio;
      // The pair shares both upper and lower edges. Native widths differ;
      // this releases enough headroom on a short desktop without tiny crops.
      const previewHeight = (contentWidth - mainWidth) / (ratioSum-mainRatio);
      const positions = [{x:0,y:0,width:mainWidth,height}];
      let left = mainWidth + space;
      for (const ratio of sources.slice(1)) {
        const previewWidth = previewHeight*ratio;
        positions.push({x:left,y:height-previewHeight,width:previewWidth,height:previewHeight});
        left += previewWidth + space;
      }
      return {height,positions,controls:{x:0,width:mainWidth},currentText:{x:mainWidth+space,width:available-mainWidth-space,measureWidth:available-height*widest-space}};
    }

    // A phone reserves a readable next pair even for the widest portrait.
    // The main source, lower edge and controls keep their height on selection.
    const hasQueue = sources.length > 1;
    const minimumQueue = hasQueue ? Math.min(4*unit,available*.22) : 0;
    const rest = sources.slice(1);
    const queueHeightPerPixel = rest.reduce((sum, ratio) => sum + 1 / ratio, 0);
    const queueGaps = space * Math.max(0, rest.length - 1);
    const height = mixedOrientation && hasQueue
      ? ((available - space) * queueHeightPerPixel + queueGaps) / (1 + mainRatio * queueHeightPerPixel)
      : (available - (hasQueue ? space + minimumQueue : 0)) / widest;
    const mainWidth = height * mainRatio;
    const positions = [{x:0,y:0,width:mainWidth,height}];
    const fitQueue = rest.length ? (height - queueGaps) / queueHeightPerPixel : 0;
    const queueWidth = Math.max(0, Math.min(available - mainWidth - space, fitQueue));
    const queueHeight = queueWidth * queueHeightPerPixel + queueGaps;
    let top = height-queueHeight;
    for(const ratio of rest) {
      const itemHeight = queueWidth/ratio;
      positions.push({x:available-queueWidth,y:top,width:queueWidth,height:itemHeight});
      top += itemHeight+space;
    }
    return {height,positions,controls:{x:0,width:mainWidth}};
  },
};

// Size the published gallery from the whole sequence so changing a frame
// cannot move the controls, the ride results, or the document below them.
export function layoutPublishedGallery({width, ratios, gap, rem, fullSequenceRatios}) {
  const [mainRatio, ...previews] = ratios;
  const widest = Math.max(...fullSequenceRatios);
  const narrowest = Math.min(...fullSequenceRatios);
  const available = width - gap * previews.length;
  const controls = {x: 0, width};
  if (!previews.length) {
    const height = width / widest;
    return {height, positions: [{x: 0, y: 0, width: height * mainRatio, height}], controls};
  }

  const previewRatio = previews.reduce((sum, ratio) => sum + ratio, 0);
  if (width >= 36 * rem) {
    const previewSpace = Math.min(available * 0.25, 9 * rem);
    const height = Math.min((available - previewSpace) / widest, 34 * rem);
    const mainWidth = height * mainRatio;
    const previewHeight = Math.min((available - mainWidth) / previewRatio, height * 0.85);
    return {
      height, controls,
      positions: [{x: 0, y: 0, width: mainWidth, height},
        ...placePreviewRow(previews, previewHeight, mainWidth + gap, height - previewHeight, gap)],
    };
  }

  const widestPortrait = Math.max(0, ...fullSequenceRatios.filter(ratio => ratio <= 1));
  const stackGaps = gap * (previews.length - 1);
  const height = ((width - gap) * previews.length + stackGaps * narrowest) /
    ((widestPortrait || widest) * previews.length + narrowest);
  if (widestPortrait && mainRatio > 1) {
    const mainHeight = Math.min(width / mainRatio, height * 0.68);
    const previewHeight = Math.min(height - mainHeight - gap, available / previewRatio);
    return {
      height, controls,
      positions: [{x: 0, y: 0, width: mainHeight * mainRatio, height: mainHeight},
        ...placePreviewRow(previews, previewHeight, 0, height - previewHeight, gap)],
    };
  }

  const stackHeightPerPixel = previews.reduce((sum, ratio) => sum + 1 / ratio, 0);
  const mainWidth = height * mainRatio;
  const previewWidth = Math.min(width - mainWidth - gap, (height - stackGaps) / stackHeightPerPixel);
  let top = height - previewWidth * stackHeightPerPixel - stackGaps;
  const positions = [{x: 0, y: 0, width: mainWidth, height}];
  for (const ratio of previews) {
    const previewHeight = previewWidth / ratio;
    positions.push({x: mainWidth + gap, y: top, width: previewWidth, height: previewHeight});
    top += previewHeight + gap;
  }
  return {height, positions, controls};
}

// Keep the lead photograph and the controls at a stable height as the full
// frames of different proportions fill the row beside it or below it.
export function layoutPhotoRowGallery({width, viewportHeight, ratios, gap, rem}) {
  const [leadRatio, ...previews] = ratios;
  if (!previews.length) return null;

  if (width < 60 * rem) {
    if (width >= 36 * rem || leadRatio <= 1) return null;
    const base = layoutPublishedGallery({width, ratios: ratios.slice(0, 3), gap, rem, fullSequenceRatios: ratios});
    const lead = base.positions[0];
    const previewHeight = base.height - lead.height - gap;
    return {
      ...base,
      positions: [lead, ...fitPreviewRow(previews, width, previewHeight, 0, base.height, gap)],
    };
  }

  const height = Math.min(29 * rem, Math.max(19 * rem, viewportHeight * .48), width / 2.4);
  const leadWidth = height * leadRatio;
  const previewStart = leadWidth + gap;
  return {
    height,
    positions: [
      {x: 0, y: 0, width: leadWidth, height},
      ...fitPreviewRow(previews, width - previewStart, height * .88, previewStart, height, gap),
    ],
    controls: {x: 0, width: leadWidth},
  };
}

function fitPreviewRow(ratios, width, heightLimit, left, bottom, gap) {
  const row = [];
  let ratioSum = 0;
  let height = heightLimit;
  for (const ratio of ratios) {
    const fit = (width - row.length * gap) / (ratioSum + ratio);
    if (row.length && fit * Math.min(ratio, ...row) < 44) break;
    row.push(ratio);
    ratioSum += ratio;
    height = Math.min(heightLimit, fit);
    if (fit <= heightLimit) break;
  }
  return placePreviewRow(row, height, left, bottom - height, gap);
}

function placePreviewRow(ratios, height, left, top, gap) {
  return ratios.map(ratio => {
    const width = height * ratio;
    const position = {x: left, y: top, width, height};
    left += width + gap;
    return position;
  });
}
