'use strict';

const { getCategoryMeta } = require('./workspaceCategories');

/**
 * Üye sayısına ve görev tamamlama oranlarına göre deterministik, birbirine geçen
 * 3 boyutlu SVG yapboz kapak verisi üreten yardımcı (UI_GUIDELINES.md, Gün 4 A2).
 *
 * Tasarım kuralları:
 * - Parçalar üye imza rengiyle değil, çalışma alanının KATEGORİ RENK ÇİFTİYLE
 *   iki renk dönüşümlü (dama tahtası düzeninde) boyanır; böylece iki kategori rengi
 *   baskın ve bütünlüklü görünür. Üye kimliği parçanın <title> / aria-label bilgisinde
 *   ve kart altındaki baş harf yuvarlaklarında yer alır.
 * - Her parça bir üyeye aittir ve tamamlama oranına (tamamlanan / atanan) göre
 *   aşağıdan yukarıya dolar. Dolmamış kısım ve boş hücreler (5 ve 7 üyede) koyu temada
 *   #ffffff (0.40) cam alt katman + kategori rengi (0.55) ile açık pastel tonda görünür.
 * - Kulakçıklar (tab/çentik) kenarın ~%26-30'u büyüklüğünde yuvarlak yapboz kulaklarıdır.
 * - SVG her zaman kendi en-boy oranını korur (preserveAspectRatio="xMidYMid meet").
 * - CSP uyumu: Satır içi style="" kesinlikle üretilmez.
 */

const MAX_PUZZLE_PIECES = 8;

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmt(num) {
  return Number(num.toFixed(2));
}

/**
 * Üye sayısına göre (1..8) satır ve sütun dizilişini belirler.
 */
function resolveGridDimensions(pieceCount) {
  const count = Math.max(1, Math.min(MAX_PUZZLE_PIECES, Number(pieceCount) || 1));
  if (count === 1) return { rows: 1, cols: 1 };
  if (count === 2) return { rows: 1, cols: 2 };
  if (count === 3) return { rows: 1, cols: 3 };
  if (count === 4) return { rows: 2, cols: 2 };
  if (count <= 6) return { rows: 2, cols: 3 };
  return { rows: 2, cols: 4 };
}

function sanitizeUid(rawUid) {
  const cleaned = String(rawUid || 'ws').replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || 'ws';
}

/**
 * Çalışma alanı kimliğine (seed) göre iç kenarların girinti/çıkıntı yönlerini (+1 / -1)
 * deterministik olarak üretir.
 */
function buildDeterministicEdges(rows, cols, seedInput) {
  const seed = Math.abs(Number(seedInput) || 1) + 7;

  const hEdges = [];
  for (let r = 0; r <= rows; r += 1) {
    const rowArr = [];
    for (let c = 0; c < cols; c += 1) {
      if (r === 0 || r === rows) {
        rowArr.push(0);
      } else {
        // Aynı hücrede hem üstten hem alttan içe doğru kulakçık çakışmaması için sütuna göre dönüşümlü yön
        const hash = (seed + c) % 2;
        rowArr.push(hash === 0 ? 1 : -1);
      }
    }
    hEdges.push(rowArr);
  }

  const vEdges = [];
  for (let r = 0; r < rows; r += 1) {
    const rowArr = [];
    for (let c = 0; c <= cols; c += 1) {
      if (c === 0 || c === cols) {
        rowArr.push(0);
      } else {
        const hash = (seed + r + c) % 2;
        rowArr.push(hash === 0 ? 1 : -1);
      }
    }
    vEdges.push(rowArr);
  }

  return { hEdges, vEdges };
}

/**
 * Yatay kenar üzerinde kenarın ~%26-30'u büyüklüğünde yuvarlak, boyunlu yapboz kulakçığı çizer.
 * Komşu iki parça aynı Bezier noktalarını ters sırayla paylaştığı için %100 boşluksuz kenetlenir.
 */
function buildHorizontalEdge(x, y, cw, knobSize, dir, forward, rEndOffset = 0) {
  if (dir === 0) {
    return forward
      ? `L ${fmt(x + cw - rEndOffset)} ${fmt(y)}`
      : `L ${fmt(x + rEndOffset)} ${fmt(y)}`;
  }

  const m = x + cw * 0.5;
  const s = knobSize;
  const d = knobSize * dir;

  const p0x = m - 0.78 * s;
  const c1x = m - 0.36 * s;
  const c1y = y - 0.04 * d;
  const c2x = m - 0.62 * s;
  const c2y = y + 0.34 * d;
  const p1x = m - 0.56 * s;
  const p1y = y + 0.64 * d;
  const c3x = m - 0.48 * s;
  const c3y = y + 1.04 * d;
  const c4x = m + 0.48 * s;
  const c4y = y + 1.04 * d;
  const p2x = m + 0.56 * s;
  const p2y = y + 0.64 * d;
  const c5x = m + 0.62 * s;
  const c5y = y + 0.34 * d;
  const c6x = m + 0.36 * s;
  const c6y = y - 0.04 * d;
  const p3x = m + 0.78 * s;

  if (forward) {
    return [
      `L ${fmt(p0x)} ${fmt(y)}`,
      `C ${fmt(c1x)} ${fmt(c1y)}, ${fmt(c2x)} ${fmt(c2y)}, ${fmt(p1x)} ${fmt(p1y)}`,
      `C ${fmt(c3x)} ${fmt(c3y)}, ${fmt(c4x)} ${fmt(c4y)}, ${fmt(p2x)} ${fmt(p2y)}`,
      `C ${fmt(c5x)} ${fmt(c5y)}, ${fmt(c6x)} ${fmt(c6y)}, ${fmt(p3x)} ${fmt(y)}`,
      `L ${fmt(x + cw - rEndOffset)} ${fmt(y)}`,
    ].join(' ');
  }

  return [
    `L ${fmt(p3x)} ${fmt(y)}`,
    `C ${fmt(c6x)} ${fmt(c6y)}, ${fmt(c5x)} ${fmt(c5y)}, ${fmt(p2x)} ${fmt(p2y)}`,
    `C ${fmt(c4x)} ${fmt(c4y)}, ${fmt(c3x)} ${fmt(c3y)}, ${fmt(p1x)} ${fmt(p1y)}`,
    `C ${fmt(c2x)} ${fmt(c2y)}, ${fmt(c1x)} ${fmt(c1y)}, ${fmt(p0x)} ${fmt(y)}`,
    `L ${fmt(x + rEndOffset)} ${fmt(y)}`,
  ].join(' ');
}

/**
 * Dikey kenar üzerinde kenarın ~%26-30'u büyüklüğünde yuvarlak, boyunlu yapboz kulakçığı çizer.
 */
function buildVerticalEdge(x, y, ch, knobSize, dir, forward, rEndOffset = 0) {
  if (dir === 0) {
    return forward
      ? `L ${fmt(x)} ${fmt(y + ch - rEndOffset)}`
      : `L ${fmt(x)} ${fmt(y + rEndOffset)}`;
  }

  const m = y + ch * 0.5;
  const s = knobSize;
  const d = knobSize * dir;

  const p0y = m - 0.78 * s;
  const c1x = x - 0.04 * d;
  const c1y = m - 0.36 * s;
  const c2x = x + 0.34 * d;
  const c2y = m - 0.62 * s;
  const p1x = x + 0.64 * d;
  const p1y = m - 0.56 * s;
  const c3x = x + 1.04 * d;
  const c3y = m - 0.48 * s;
  const c4x = x + 1.04 * d;
  const c4y = m + 0.48 * s;
  const p2x = x + 0.64 * d;
  const p2y = m + 0.56 * s;
  const c5x = x + 0.34 * d;
  const c5y = m + 0.62 * s;
  const c6x = x - 0.04 * d;
  const c6y = m + 0.36 * s;
  const p3y = m + 0.78 * s;

  if (forward) {
    return [
      `L ${fmt(x)} ${fmt(p0y)}`,
      `C ${fmt(c1x)} ${fmt(c1y)}, ${fmt(c2x)} ${fmt(c2y)}, ${fmt(p1x)} ${fmt(p1y)}`,
      `C ${fmt(c3x)} ${fmt(c3y)}, ${fmt(c4x)} ${fmt(c4y)}, ${fmt(p2x)} ${fmt(p2y)}`,
      `C ${fmt(c5x)} ${fmt(c5y)}, ${fmt(c6x)} ${fmt(c6y)}, ${fmt(x)} ${fmt(p3y)}`,
      `L ${fmt(x)} ${fmt(y + ch - rEndOffset)}`,
    ].join(' ');
  }

  return [
    `L ${fmt(x)} ${fmt(p3y)}`,
    `C ${fmt(c6x)} ${fmt(c6y)}, ${fmt(c5x)} ${fmt(c5y)}, ${fmt(p2x)} ${fmt(p2y)}`,
    `C ${fmt(c4x)} ${fmt(c4y)}, ${fmt(c3x)} ${fmt(c3y)}, ${fmt(p1x)} ${fmt(p1y)}`,
    `C ${fmt(c2x)} ${fmt(c2y)}, ${fmt(c1x)} ${fmt(c1y)}, ${fmt(x)} ${fmt(p0y)}`,
    `L ${fmt(x)} ${fmt(y + rEndOffset)}`,
  ].join(' ');
}

/**
 * Hücrenin dış köşe yuvarlaklıklarını da içeren tam yapboz path'ini oluşturur.
 */
function buildCellPath(opts) {
  const {
    x,
    y,
    cw,
    ch,
    R,
    tl,
    tr,
    br,
    bl,
    topDir,
    rightDir,
    bottomDir,
    leftDir,
    hKnob,
    vKnob,
  } = opts;

  const parts = [];
  parts.push(`M ${fmt(x + (tl ? R : 0))} ${fmt(y)}`);
  parts.push(buildHorizontalEdge(x, y, cw, hKnob, topDir, true, tr ? R : 0));
  if (tr) {
    parts.push(`A ${fmt(R)} ${fmt(R)} 0 0 1 ${fmt(x + cw)} ${fmt(y + R)}`);
  }
  parts.push(buildVerticalEdge(x + cw, y, ch, vKnob, rightDir, true, br ? R : 0));
  if (br) {
    parts.push(`A ${fmt(R)} ${fmt(R)} 0 0 1 ${fmt(x + cw - R)} ${fmt(y + ch)}`);
  }
  parts.push(buildHorizontalEdge(x, y + ch, cw, hKnob, bottomDir, false, bl ? R : 0));
  if (bl) {
    parts.push(`A ${fmt(R)} ${fmt(R)} 0 0 1 ${fmt(x)} ${fmt(y + ch - R)}`);
  }
  parts.push(buildVerticalEdge(x, y, ch, vKnob, leftDir, false, tl ? R : 0));
  if (tl) {
    parts.push(`A ${fmt(R)} ${fmt(R)} 0 0 1 ${fmt(x + R)} ${fmt(y)}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

/**
 * Ekran okuyucular için Türkçe aria-label metni üretir.
 * Örn: "Ayşe %50, Mehmet %100 tamamladı"
 */
function buildAccessibleLabel(workspaceName, visiblePieces, extraMemberCount) {
  const memberPieces = visiblePieces.filter((p) => !p.isEmptySlot && !p.isPartnerHalf);
  if (memberPieces.length === 0) {
    return `${workspaceName || 'Çalışma alanı'} yapboz kapağı`;
  }

  const allHaveTasks = memberPieces.every((p) => p.hasAssignedTasks);
  if (allHaveTasks) {
    const parts = memberPieces.map((p) => `${p.shortName} %${p.percent}`);
    const suffix = extraMemberCount > 0 ? ` (+${extraMemberCount} üye daha)` : '';
    return `${parts.join(', ')} tamamladı${suffix}`;
  }

  const parts = memberPieces.map((p) =>
    p.hasAssignedTasks
      ? `${p.shortName} %${p.percent} tamamladı`
      : `${p.shortName} görev atanmadı`
  );
  if (extraMemberCount > 0) {
    parts.push(`+${extraMemberCount} üye daha`);
  }
  return parts.join(', ');
}

/**
 * Üye listesi, kategori ve çalışma alanı bilgisinden 3 boyutlu SVG yapboz kapak modelini üretir.
 *
 * @param {Object} options
 * @param {number|string} options.workspaceId
 * @param {string} [options.workspaceName]
 * @param {string} [options.category='diger'] - Çalışma alanı kategorisi ('ev','proje','ders','seyahat','spor','diger')
 * @param {'card'|'hero'} [options.variant='card']
 * @param {string} [options.uid]
 * @param {Array<Object>} options.members
 */
function buildPuzzleCover(options = {}) {
  const variant = options.variant === 'hero' ? 'hero' : 'card';
  const width = variant === 'hero' ? 400 : 360;
  const height = variant === 'hero' ? 152 : 104;
  const pad = variant === 'hero' ? 8 : 5;
  const boardX = pad;
  const boardY = pad;
  const boardW = width - pad * 2;
  const boardH = height - pad * 2;
  const cornerR = variant === 'hero' ? 17 : 14;

  const workspaceId = Number(options.workspaceId) || 1;
  const uid = sanitizeUid(options.uid || `${variant}-${workspaceId}`);
  const categoryMeta = getCategoryMeta(options.category);
  const [catColor1, catColor2] = categoryMeta.pair;

  const rawMembers = Array.isArray(options.members) ? options.members : [];
  const visibleMembers = rawMembers.slice(0, MAX_PUZZLE_PIECES);
  const extraMemberCount = Math.max(0, rawMembers.length - MAX_PUZZLE_PIECES);

  const memberPieceCount = Math.max(1, visibleMembers.length);
  // Tek üyeli alanda da görsel olarak iki büyük kategori parçası bütünlüğünü korumak için
  // 1x2 iki kenetli yarı çizilir ve ikisi birlikte o tek üyenin doluluk oranıyla dolar.
  const isSingleMemberSplit = memberPieceCount === 1;
  const { rows, cols } = isSingleMemberSplit
    ? { rows: 1, cols: 2 }
    : resolveGridDimensions(memberPieceCount);

  const totalCells = rows * cols;
  const cw = boardW / cols;
  const ch = boardH / rows;

  // Kulakçık boyutu: kenar uzunluğunun yaklaşık %27-29'u (belirgin, yuvarlak yapboz kulakları)
  const hKnob = rows > 1 ? Math.min(cw * 0.27, ch * 0.27) : 0;
  const vKnob = cols > 1 ? Math.min(ch * 0.28, cw * 0.26) : 0;

  const { hEdges, vEdges } = buildDeterministicEdges(rows, cols, workspaceId);

  // Kategoriye ait 2 adet 3B dikey (üstten açığa) gradyan + cam parlama + dış ışıma + benzersiz 45° tarama deseni
  const grad1Id = `sbPzCat1-${uid}`;
  const grad2Id = `sbPzCat2-${uid}`;
  const sheenGradId = `sbPzSheen-${uid}`;
  const glowFilterId = `sbPzGlow-${uid}`;
  const hatchPatternId = `sbPzHatch-${uid}`;

  const gradients = [
    {
      id: grad1Id,
      topColor: catColor1.top,
      mainColor: catColor1.main,
      bottomColor: catColor1.bottom,
    },
    {
      id: grad2Id,
      topColor: catColor2.top,
      mainColor: catColor2.main,
      bottomColor: catColor2.bottom,
    },
  ];

  const pieces = [];

  for (let idx = 0; idx < totalCells; idx += 1) {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = boardX + c * cw;
    const y = boardY + r * ch;

    const topDir = hEdges[r][c];
    const rightDir = vEdges[r][c + 1];
    const bottomDir = hEdges[r + 1][c];
    const leftDir = vEdges[r][c];

    const tl = r === 0 && c === 0;
    const tr = r === 0 && c === cols - 1;
    const br = r === rows - 1 && c === cols - 1;
    const bl = r === rows - 1 && c === 0;

    const d = buildCellPath({
      x,
      y,
      cw,
      ch,
      R: cornerR,
      tl,
      tr,
      br,
      bl,
      topDir,
      rightDir,
      bottomDir,
      leftDir,
      hKnob,
      vKnob,
    });

    // İki kategori rengi dama tahtası gibi dönüşümlü ((r + c) % 2) seçilir:
    // böylece komşu her iki parça her zaman zıt kategori rengini alır.
    const useFirstCatColor = (r + c) % 2 === 0;
    const shade = useFirstCatColor ? catColor1 : catColor2;
    const gradId = useFirstCatColor ? grad1Id : grad2Id;

    const boxTop = y - (topDir < 0 ? hKnob * 1.12 : 0);
    const boxBottom = y + ch + (bottomDir > 0 ? hKnob * 1.12 : 0);
    const boxLeft = x - (leftDir < 0 ? vKnob * 1.12 : 0);
    const boxRight = x + cw + (rightDir > 0 ? vKnob * 1.12 : 0);
    const boxWidth = boxRight - boxLeft;
    const boxHeight = boxBottom - boxTop;

    const member = isSingleMemberSplit
      ? visibleMembers[0] || null
      : visibleMembers[idx] || null;
    const isPartnerHalf = isSingleMemberSplit && idx === 1;

    if (!member) {
      // 5 veya 7 üyede boş kalan ızgara hücresi -> pastel + çapraz tarama + kesik kenar
      pieces.push({
        index: idx,
        d,
        isEmptySlot: true,
        isPartnerHalf: false,
        hasAssignedTasks: false,
        ratio: 0,
        percent: 0,
        isFull: false,
        isPartial: false,
        cssClass: 'sb-puzzle-cover__piece sb-puzzle-cover__piece--empty',
        mainColor: shade.main,
        gradId,
        shapeClipId: null,
        unfilledClipId: null,
        filledClipId: null,
        unfilledRect: null,
        filledRect: null,
        meniscus: null,
        checkBadge: null,
        tooltip: 'Boş yapboz yuvası',
      });
      continue;
    }

    const assignedCount = Math.max(0, Number(member.assignedTaskCount) || 0);
    const completedCount = Math.max(
      0,
      Math.min(assignedCount, Number(member.completedTaskCount) || 0)
    );
    const hasAssignedTasks = assignedCount > 0;
    const ratio = hasAssignedTasks ? completedCount / assignedCount : 0;
    const percent = Math.round(ratio * 100);
    const isFull = hasAssignedTasks && completedCount === assignedCount;
    const isPartial = ratio > 0 && ratio < 1;

    const fullName =
      (typeof member.fullName === 'string' && member.fullName.trim()) ||
      'Üye';
    const shortName =
      (typeof member.firstName === 'string' && member.firstName.trim()) ||
      fullName.split(/\s+/)[0] ||
      'Üye';

    let shapeClipId = null;
    let unfilledClipId = null;
    let filledClipId = null;
    let unfilledRect = null;
    let filledRect = null;
    let meniscus = null;

    if (isPartial) {
      // Kısmi dolulukta yatay bantlarla dolu ve boş yarı ayrılır; sınır çizgisi parça şekline kırpılır.
      const fillH = boxHeight * ratio;
      const splitY = boxBottom - fillH;
      const rx = fmt(boxLeft - 2);
      const rw = fmt(boxWidth + 4);

      shapeClipId = `sbPzShp-${uid}-${idx}`;
      unfilledClipId = `sbPzUnf-${uid}-${idx}`;
      filledClipId = `sbPzFil-${uid}-${idx}`;

      unfilledRect = {
        x: rx,
        y: fmt(boxTop - 2),
        width: rw,
        height: fmt(Math.max(0, splitY - (boxTop - 2))),
      };
      filledRect = {
        x: rx,
        y: fmt(splitY),
        width: rw,
        height: fmt(boxBottom + 2 - splitY),
      };
      meniscus = {
        x1: rx,
        x2: fmt(boxLeft + boxWidth + 2),
        y: fmt(splitY),
      };
    }

    // %100 tamamlanan parçanın güvenli sağ-üst iç köşesinde küçük beyaz tik rozeti
    // (tek üyeli ikiye bölünmüş kapakta yalnızca sağ yarıya konur ki iki tik tekrarlanmasın)
    let checkBadge = null;
    if (isFull && (!isSingleMemberSplit || isPartnerHalf)) {
      const badgeInsetX = variant === 'hero' ? 14 : 12;
      const badgeInsetY = variant === 'hero' ? 14 : 12;
      const bx = fmt(x + cw - badgeInsetX);
      const by = fmt(y + badgeInsetY);
      const br = variant === 'hero' ? 7.5 : 6.4;
      const s = variant === 'hero' ? 1 : 0.86;
      checkBadge = {
        cx: bx,
        cy: by,
        r: br,
        checkPath: `M ${fmt(bx - 3.1 * s)} ${fmt(by + 0.2 * s)} L ${fmt(bx - 0.7 * s)} ${fmt(by + 2.5 * s)} L ${fmt(bx + 3.4 * s)} ${fmt(by - 2.1 * s)}`,
      };
    }

    const pieceClasses = ['sb-puzzle-cover__piece'];
    if (!hasAssignedTasks || ratio === 0) {
      pieceClasses.push('sb-puzzle-cover__piece--pale');
    } else if (isFull) {
      pieceClasses.push('sb-puzzle-cover__piece--full');
    } else {
      pieceClasses.push('sb-puzzle-cover__piece--partial');
    }

    const tooltip = hasAssignedTasks
      ? `${fullName} — ${completedCount}/${assignedCount} görev (%${percent})`
      : `${fullName} — Henüz görev atanmadı`;

    pieces.push({
      index: idx,
      d,
      isEmptySlot: false,
      isPartnerHalf,
      shortName,
      fullName,
      assignedCount,
      completedCount,
      hasAssignedTasks,
      ratio,
      percent,
      isFull,
      isPartial,
      cssClass: pieceClasses.join(' '),
      mainColor: shade.main,
      gradId,
      shapeClipId,
      unfilledClipId,
      filledClipId,
      unfilledRect,
      filledRect,
      meniscus,
      checkBadge,
      tooltip,
    });
  }

  const ariaLabel = buildAccessibleLabel(
    options.workspaceName,
    pieces,
    extraMemberCount
  );

  return {
    uid,
    variant,
    width,
    height,
    viewBox: `0 0 ${width} ${height}`,
    rows,
    cols,
    extraMemberCount,
    ariaLabel,
    sheenGradId,
    glowFilterId,
    hatchPatternId,
    gradients,
    pieces,
  };
}

module.exports = {
  MAX_PUZZLE_PIECES,
  escapeXml,
  resolveGridDimensions,
  buildPuzzleCover,
};
