import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroCanvas } from './webgl/heroCanvas';
import { initSpecsCanvas } from './webgl/specsCanvas';
import {
  initRacket3DModel,
  type Racket3DController,
} from './webgl/racket3dModel';
import {
  useTransparentCutout,
  type MeshCutoutBounds,
} from './utils/transparentCutout';
import studioCutoutImg from './assets/images/racket_studio_cutout_1797452410587.jpg';
import graphiteStudioImg from './assets/images/racket_finish_graphite_studio_1797529128076.jpg';
import sageStudioImg from './assets/images/racket_finish_sage_studio_1797529128767.jpg';
import moroccoTerraceImg from './assets/images/racket_morocco_terrace_1797529129709.jpg';
import macroMeshArcImg from './assets/images/racket_macro_mesh_arc_1797529129874.jpg';
import showcaseDockImg from './assets/images/racket_showcase_dock_1797452411258.jpg';
import showcaseUvNightImg from './assets/images/racket_showcase_uv_night_1797452412881.jpg';
import bedroomDayAlignedImg from './assets/images/racket_bedroom_day_aligned_1797529131116.jpg';
import bedroomUvAlignedImg from './assets/images/racket_bedroom_uv_aligned_1797529131006.jpg';

gsap.registerPlugin(ScrollTrigger);

// Replace with your active Moroccan store WhatsApp number (country code 212 without +)
const WHATSAPP_PHONE = '212600000000';

type FinishId = 'chalk' | 'graphite' | 'sage';
type PackLabel = 'قطعة واحدة + قاعدة' | 'عرض مضربين' | 'عرض 3 مضارب';
type ReviewCategory = 'all' | 'uv' | 'daily';

interface CustomerReview {
  id: string;
  name: string;
  city: string;
  pack: PackLabel;
  category: Exclude<ReviewCategory, 'all'>;
  rating: string;
  quote: string;
}

interface BagItem {
  finish: FinishId;
  pack: PackLabel;
  price: number;
  qty: number;
}

interface ConfirmedOrder {
  orderNumber: string;
  items: BagItem[];
  total: number;
  name: string;
  phone: string;
  city: string;
  address: string;
  whatsappUrl: string;
}

const FINISH_STUDIO_ASSETS: Record<
  FinishId,
  { src: string; bounds: MeshCutoutBounds }
> = {
  chalk: {
    src: studioCutoutImg,
    bounds: { cx: 0.498, cy: 0.287, rx: 0.148, ry: 0.164, whiteFloor: 244 },
  },
  graphite: {
    src: graphiteStudioImg,
    bounds: { cx: 0.5, cy: 0.272, rx: 0.162, ry: 0.174, whiteFloor: 240 },
  },
  sage: {
    src: sageStudioImg,
    bounds: { cx: 0.5, cy: 0.27, rx: 0.162, ry: 0.174, whiteFloor: 240 },
  },
};

const FINISH_META: Record<FinishId, { name: string; dot: string }> = {
  chalk: { name: 'أبيض مطفي', dot: '#ECEEF2' },
  graphite: { name: 'رمادي داكن', dot: '#2A2F3D' },
  sage: { name: 'أخضر معدني', dot: '#6A836E' },
};

const HERO_FINISHES: FinishId[] = ['chalk', 'graphite', 'sage'];

const PACK_OPTIONS: { pack: PackLabel; price: number; scale: number }[] = [
  { pack: 'قطعة واحدة + قاعدة', price: 199, scale: 0.94 },
  { pack: 'عرض مضربين', price: 349, scale: 1.0 },
  { pack: 'عرض 3 مضارب', price: 499, scale: 1.06 },
];

const MOROCCO_CITIES = [
  'الدار البيضاء',
  'الرباط',
  'سلا',
  'مراكش',
  'طنجة',
  'فاس',
  'أكادير',
  'مكناس',
  'وجدة',
  'تطوان',
  'القنيطرة',
  'المحمدية',
  'الجديدة',
  'بني ملال',
  'الناظور',
  'مدينة أخرى',
];

const SHOWCASE_STAGES = [
  {
    src: moroccoTerraceImg,
    alt: 'مضرب فولتا شيلد مع قاعدة الشحن على طاولة حجرية في تراس رياضي مغربي مشمس',
    title: 'أناقة مغربية وحماية ذكية',
    sub: 'تصميم عصري ينسجم مع التراس، الصالون وغرفة النوم',
  },
  {
    src: macroMeshArcImg,
    alt: 'صورة ماكرو للشبكة المعدنية ثلاثية الطبقات مع شرارة كهربائية بقوة 3000 فولت',
    title: 'صعق فوري 3000 فولت',
    sub: 'شبكة معدنية عالية الكثافة تقضي على البعوض فور التلامس',
  },
  {
    src: showcaseDockImg,
    alt: 'مضرب فولتا شيلد مثبت عمودياً في قاعدة شحن USB على مكتب داكن',
    title: 'قاعدة شحن USB ذكية',
    sub: 'بطارية ليثيوم 1200 مللي أمبير تشحن بسهولة وتدوم طويلاً',
  },
  {
    src: showcaseUvNightImg,
    alt: 'مضرب فولتا شيلد يضيء بالأشعة فوق البنفسجية ليلاً على طاولة السرير',
    title: 'مصيدة ليلية بالأشعة UV',
    sub: 'إضاءة بنفسجية تجذب البعوض وتقضي عليه بصمت تام أثناء نومك',
  },
];

const MOROCCAN_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    name: 'يوسف العلمي',
    city: 'الدار البيضاء',
    pack: 'عرض مضربين',
    category: 'uv',
    rating: '5.0',
    quote:
      'صراحة نفعنا بزاف هاد الصيف، بالليل كنخليه فوق القاعدة ديالو في بيت النعاس بالضوء البنفسجي وكيجبد الناموس بوحدو بلا مبيدات وبلا صداع. التوصيل وصلني لغد ليه.',
  },
  {
    id: 'rev-2',
    name: 'سلمى بنجلون',
    city: 'الرباط',
    pack: 'قطعة واحدة + قاعدة',
    category: 'daily',
    rating: '5.0',
    quote:
      'الجودة ديال البلاستيك والشبكة ممتازة ومقارنة مع المضارب العادية اللي كتخسر دغيا هادا صحيح وخفيف فـ اليد. أمان الأطفال في الطبقة الخارجية عاطي راحة البال.',
  },
  {
    id: 'rev-3',
    name: 'أمين التازي',
    city: 'مراكش',
    pack: 'عرض 3 مضارب',
    category: 'daily',
    rating: '4.9',
    quote:
      'فـ مراكش مع السخونية كيكون الناموس كثير، خديت عرض 3 مضارب للدار والجردة. البطارية كتدوم أيام وشحن USB ساهل بزاف، والدفع عند الاستلام كان مضبوط.',
  },
  {
    id: 'rev-4',
    name: 'خديجة بوعبيد',
    city: 'طنجة',
    pack: 'عرض مضربين',
    category: 'uv',
    rating: '5.0',
    quote:
      'الضوء البنفسجي خفيف وما كيبرزطش فـ النعاس، والصباح كنلقى الشبكة قضات على البعوض كامل. الخدمة عبر واتساب كانت سريعة والسيد ديال التوصيل تعامل مزيان.',
  },
  {
    id: 'rev-5',
    name: 'مراد الإدريسي',
    city: 'أكادير',
    pack: 'قطعة واحدة + قاعدة',
    category: 'daily',
    rating: '4.8',
    quote:
      'القوة ديال 3000 فولت فورية من أول ضربة حتى للذباب الصغير. اللي عجبني أكثر هو أنه كيتحط واقف فوق المكتب بشكل أنيق وما كياخدش مساحة.',
  },
  {
    id: 'rev-6',
    name: 'نادية الفاسي',
    city: 'فاس',
    pack: 'عرض مضربين',
    category: 'uv',
    rating: '5.0',
    quote:
      'ما بقيناش كنستعملو البخاخات الكيماوية في غرف الدراري. مضرب بالنهار ومصيدة ليلية بالليل، عملي جداً وثمن مناسب مقارنة بالجودة ديالو.',
  },
];

function buildWhatsAppUrl(
  items: BagItem[],
  total: number,
  customer?: {
    orderNumber?: string;
    name?: string;
    phone?: string;
    city?: string;
    address?: string;
  }
): string {
  const lines: string[] = [
    'السلام عليكم، أريد طلب مضرب الناموس الكهربائي فولتا شيلد (الدفع عند الاستلام):',
  ];

  if (customer?.orderNumber) {
    lines.push(`رقم الطلب: #${customer.orderNumber}`);
  }

  lines.push('');
  items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.pack} (${FINISH_META[item.finish].name}) × ${item.qty} — ${item.price * item.qty} درهم`
    );
  });

  lines.push('');
  lines.push(`المجموع: ${total} درهم`);
  lines.push('التوصيل: مجاني لجميع مدن المغرب');
  lines.push('طريقة الدفع: الدفع عند الاستلام');

  if (customer?.name || customer?.phone || customer?.city || customer?.address) {
    lines.push('');
    lines.push('معلومات التوصيل:');
    if (customer.name) lines.push(`الاسم: ${customer.name}`);
    if (customer.phone) lines.push(`الهاتف: ${customer.phone}`);
    if (customer.city) lines.push(`المدينة: ${customer.city}`);
    if (customer.address) lines.push(`العنوان: ${customer.address}`);
  }

  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [finish, setFinish] = useState<FinishId>('chalk');
  const [pack, setPack] = useState<PackLabel>('قطعة واحدة + قاعدة');
  const [price, setPrice] = useState<number>(199);
  const [activeStage, setActiveStage] = useState<number>(0);
  const [captionBlur, setCaptionBlur] = useState<boolean>(false);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [splitAnimate, setSplitAnimate] = useState<boolean>(false);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewCategory>('all');
  const [orderViewMode, setOrderViewMode] = useState<'3d' | 'studio'>('3d');
  const [modelUvMode, setModelUvMode] = useState<boolean>(true);
  const [modelExploded, setModelExploded] = useState<boolean>(false);
  const [heroUvHover, setHeroUvHover] = useState<boolean>(false);

  // COD Customer Form State
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerCity, setCustomerCity] = useState<string>('الدار البيضاء');
  const [customerAddress, setCustomerAddress] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(
    null
  );

  // Pre-compute transparent cutouts for all 3 studio finish models for instant switching
  const chalkCutout = useTransparentCutout(
    FINISH_STUDIO_ASSETS.chalk.src,
    FINISH_STUDIO_ASSETS.chalk.bounds
  );
  const graphiteCutout = useTransparentCutout(
    FINISH_STUDIO_ASSETS.graphite.src,
    FINISH_STUDIO_ASSETS.graphite.bounds
  );
  const sageCutout = useTransparentCutout(
    FINISH_STUDIO_ASSETS.sage.src,
    FINISH_STUDIO_ASSETS.sage.bounds
  );

  const cutoutsByFinish: Record<
    FinishId,
    { resolvedSrc: string; isCutoutReady: boolean }
  > = {
    chalk: chalkCutout,
    graphite: graphiteCutout,
    sage: sageCutout,
  };
  const activeCutout = cutoutsByFinish[finish];
  const activeBounds = FINISH_STUDIO_ASSETS[finish].bounds;
  const cutoutSrc = activeCutout.resolvedSrc;
  const isCutoutReady = activeCutout.isCutoutReady;

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const order3dMountRef = useRef<HTMLDivElement | null>(null);
  const racket3dCtrlRef = useRef<Racket3DController | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const compWrapRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const stageIdxRef = useRef<number>(0);
  const stageTimerRef = useRef<number | null>(null);
  const selectedConfigRef = useRef<{
    finish: FinishId;
    pack: PackLabel;
    price: number;
  }>({ finish: 'chalk', pack: 'قطعة واحدة + قاعدة', price: 199 });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    racket3dCtrlRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (orderViewMode !== '3d') {
      racket3dCtrlRef.current?.dispose();
      racket3dCtrlRef.current = null;
      return;
    }

    const mount = order3dMountRef.current;
    if (!mount) return;
    const ctrl = initRacket3DModel(mount, {
      finish,
      uvMode: modelUvMode,
      exploded: modelExploded,
      theme,
    });
    racket3dCtrlRef.current = ctrl;

    return () => {
      ctrl.dispose();
      if (racket3dCtrlRef.current === ctrl) {
        racket3dCtrlRef.current = null;
      }
    };
    // Intentionally mounted once per 3d view toggle; live prop changes sync below without recreating scene
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderViewMode]);

  useEffect(() => {
    racket3dCtrlRef.current?.setFinish(finish);
  }, [finish]);

  useEffect(() => {
    racket3dCtrlRef.current?.setUvMode(modelUvMode);
  }, [modelUvMode]);

  useEffect(() => {
    racket3dCtrlRef.current?.setExploded(modelExploded);
  }, [modelExploded]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);
    const cleanupSpecsGl = initSpecsCanvas(specsCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let lenisTicker: ((time: number) => void) | null = null;
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let velX = 0;
    let velY = 0;
    let tiltTicker: (() => void) | null = null;

    const heroStage = heroStageRef.current;
    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 14;
      targetRotX = -ny * 10;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      tiltTicker = () => {
        const ax = (targetRotX - curRotX) * 0.08;
        const ay = (targetRotY - curRotY) * 0.08;
        velX = (velX + ax) * 0.82;
        velY = (velY + ay) * 0.82;
        curRotX += velX;
        curRotY += velY;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(${(-curRotY * 1.4).toFixed(1)}px) scale(${1 - Math.abs(curRotX) * 0.01})`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    const gsapCtx = gsap.context(() => {
      if (prefersReduced) return;

      const frames = frameRefs.current.filter(
        (el): el is HTMLElement => el !== null
      );
      if (showcaseRef.current && frames.length === 4) {
        const isMobile = window.matchMedia('(max-width: 768px)').matches;
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: showcaseRef.current,
            start: 'top top',
            end: isMobile ? '+=135%' : '+=200%',
            pin: true,
            scrub: 0.65,
            onUpdate: (self: { progress: number }) => {
              const t = self.progress * 3.5;
              let nextIdx = 0;
              if (t >= 3.07) nextIdx = 3;
              else if (t >= 2.02) nextIdx = 2;
              else if (t >= 0.97) nextIdx = 1;

              if (nextIdx !== stageIdxRef.current) {
                stageIdxRef.current = nextIdx;
                setCaptionBlur(true);
                if (stageTimerRef.current !== null) {
                  window.clearTimeout(stageTimerRef.current);
                }
                stageTimerRef.current = window.setTimeout(() => {
                  stageTimerRef.current = null;
                  setActiveStage(nextIdx);
                  setCaptionBlur(false);
                }, 100);
              }
            },
          },
        });

        const wipeStarts = [0.25, 1.3, 2.35];
        frames.forEach((frame, i) => {
          if (i === 0) return;
          tl.fromTo(
            frame,
            { clipPath: 'inset(0 0 0 100%)' },
            { clipPath: 'inset(0 0 0 0%)', ease: 'none', duration: 0.8 },
            wipeStarts[i - 1]
          );
        });
        tl.set({}, {}, 3.5);
      }

      if (bentoGridRef.current) {
        gsap.from('.reveal-tile', {
          y: 28,
          scale: 0.96,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: bentoGridRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      }
    });

    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      cleanupHeroGl();
      cleanupSpecsGl();
      gsapCtx.revert();
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const selectStage = (idx: number) => {
    stageIdxRef.current = idx;
    setCaptionBlur(true);
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
    }
    stageTimerRef.current = window.setTimeout(() => {
      stageTimerRef.current = null;
      setActiveStage(idx);
      setCaptionBlur(false);
    }, 110);
    frameRefs.current.forEach((frame, i) => {
      if (!frame) return;
      frame.style.clipPath =
        i <= idx ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)';
    });
  };

  const updateSplit = (pct: number, animate: boolean) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setSplitAnimate(animate);
    setSplitPct(clamped);
  };

  const handleCompPointerDown = (e: {
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerMove = (e: {
    currentTarget: HTMLDivElement;
    clientX: number;
  }) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerUp = () => {
    isDraggingRef.current = false;
  };

  const selectFinish = (nextFinish: FinishId) => {
    selectedConfigRef.current.finish = nextFinish;
    setFinish(nextFinish);
  };

  const selectPack = (nextPack: PackLabel, nextPrice: number) => {
    selectedConfigRef.current.pack = nextPack;
    selectedConfigRef.current.price = nextPrice;
    setPack(nextPack);
    setPrice(nextPrice);
  };

  const addToBag = () => {
    setConfirmedOrder(null);
    setFormError('');
    const activeCfg = selectedConfigRef.current;
    setBag((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.finish === activeCfg.finish && item.pack === activeCfg.pack
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          finish: activeCfg.finish,
          pack: activeCfg.pack,
          price: activeCfg.price,
          qty: 1,
        },
      ];
    });
    setDrawerOpen(true);
  };

  const updateBagQty = (idx: number, delta: number) => {
    setConfirmedOrder(null);
    setBag((prev) => {
      const next = [...prev];
      const updatedQty = next[idx].qty + delta;
      if (updatedQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...next[idx], qty: updatedQty };
      }
      return next;
    });
  };

  const handleCodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\s+/g, '');
    const cleanAddress = customerAddress.trim();

    if (cleanName.length < 2) {
      setFormError('المرجو إدخال الاسم الكامل لتأكيد الطلب.');
      return;
    }
    if (!/^(?:\+?212|0)[5-7]\d{8}$/.test(cleanPhone)) {
      setFormError('المرجو إدخال رقم هاتف مغربي صحيح (مثال: 0612345678).');
      return;
    }
    if (cleanAddress.length < 5) {
      setFormError('المرجو إدخال عنوان التوصيل أو الحي بشكل واضح.');
      return;
    }

    setFormError('');
    const orderNumber = `VS-${Math.floor(1000 + Math.random() * 9000)}`;
    const itemsSnapshot = [...bag];
    const orderTotal = itemsSnapshot.reduce(
      (sum, item) => sum + item.price * item.qty,
      0
    );

    const whatsappUrl = buildWhatsAppUrl(itemsSnapshot, orderTotal, {
      orderNumber,
      name: cleanName,
      phone: cleanPhone,
      city: customerCity,
      address: cleanAddress,
    });

    setConfirmedOrder({
      orderNumber,
      items: itemsSnapshot,
      total: orderTotal,
      name: cleanName,
      phone: cleanPhone,
      city: customerCity,
      address: cleanAddress,
      whatsappUrl,
    });
    setBag([]);
  };

  const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
  const activeScale =
    PACK_OPTIONS.find((p) => p.pack === pack)?.scale ?? 1.0;

  const quickWhatsAppUrl = buildWhatsAppUrl(
    [{ finish, pack, price, qty: 1 }],
    price
  );

  const drawerWhatsAppUrl = buildWhatsAppUrl(bag, totalPrice, {
    name: customerName.trim() || undefined,
    phone: customerPhone.trim() || undefined,
    city: customerCity || undefined,
    address: customerAddress.trim() || undefined,
  });

  const filteredReviews =
    reviewFilter === 'all'
      ? MOROCCAN_REVIEWS
      : MOROCCAN_REVIEWS.filter((item) => item.category === reviewFilter);

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      <header className="site-header" id="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-lockup" aria-label="فولتا شيلد الرئيسية">
            <svg
              className="brand-mark"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="5"
                y="2.5"
                width="14"
                height="15"
                rx="7"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <line
                x1="12"
                y1="17.5"
                x2="12"
                y2="22"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M12.5 6.5L9.8 10.5H12.4L11.5 13.8L14.2 9.8H11.6L12.5 6.5Z"
                fill="currentColor"
              />
            </svg>
            <span className="brand-wordmark">فولتا</span>
          </a>

          <nav className="header-nav" aria-label="القائمة الرئيسية">
            <a href="#showcase" className="nav-link">
              المعرض
            </a>
            <a href="#modes" className="nav-link">
              الأوضاع
            </a>
            <a href="#craft" className="nav-link">
              المواصفات
            </a>
            <a href="#reviews" className="nav-link">
              الآراء
            </a>
            <button
              type="button"
              className="icon-btn theme-toggle"
              id="theme-toggle"
              aria-label="تبديل المظهر الفاتح والداكن"
              title="تبديل المظهر"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              <svg
                id="theme-icon-sun"
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="128" cy="128" r="56" stroke="currentColor" strokeWidth="18" />
                <line x1="128" y1="24" x2="128" y2="44" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="128" y1="212" x2="128" y2="232" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="24" y1="128" x2="44" y2="128" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="212" y1="128" x2="232" y2="128" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="54" y1="54" x2="68" y2="68" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="188" y1="188" x2="202" y2="202" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="54" y1="202" x2="68" y2="188" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="188" y1="68" x2="202" y2="54" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
              </svg>
              <svg
                id="theme-icon-moon"
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M210.69 158.18A96.78 96.78 0 0 1 192 160 96.11 96.11 0 0 1 96 64a96.78 96.78 0 0 1 1.82-18.69A96.04 96.04 0 1 0 210.69 158.18Z"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              className="icon-btn bag-trigger"
              id="bag-trigger"
              aria-label="فتح سلة الطلب"
              onClick={() => setDrawerOpen(true)}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="32"
                  y="72"
                  width="192"
                  height="144"
                  rx="16"
                  stroke="currentColor"
                  strokeWidth="18"
                />
                <path
                  d="M88 72V64a40 40 0 0 1 80 0v8"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              </svg>
              <span className="bag-count" id="bag-count">
                {totalQty}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main>
        {/* SECTION 1: Asymmetric Split Hero */}
        <section id="hero" className="hero">
          <canvas
            ref={heroCanvasRef}
            id="hero-gl-canvas"
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container hero-grid">
            <div className="hero-copy">
              <h1 className="hero-title">ليالٍ هادئة. حماية فورية.</h1>
              <p className="hero-sub">
                مضرب ناموس كهربائي 2 في 1 بقوة 3000 فولت ومصيدة ليلية بالأشعة فوق
                البنفسجية، بشبكة أمان ثلاثية وقاعدة شحن USB، مع توصيل مجاني بالمغرب.
              </p>

              <div className="hero-actions">
                <a href="#order" className="btn btn-primary magnetic-btn">
                  اطلب الآن — 199 درهم
                </a>
                <a href="#showcase" className="btn btn-ghost">
                  اكتشف المزيد
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <line
                      x1="192"
                      y1="64"
                      x2="64"
                      y2="192"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="168 192 64 192 64 88"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </div>

              <div className="cod-meta-line">
                <span>الدفع عند الاستلام</span>
                <span aria-hidden="true">·</span>
                <span>توصيل مجاني لجميع مدن المغرب</span>
                <span aria-hidden="true">·</span>
                <span>الطلب عبر واتساب</span>
              </div>
            </div>

            <div
              className={`hero-stage${heroUvHover ? ' is-uv-hover' : ''}`}
              ref={heroStageRef}
              id="hero-stage"
            >
              <div
                className="product-tilt-wrap"
                ref={tiltWrapRef}
                id="product-tilt-wrap"
              >
                <div
                  className="hero-racket-frame"
                  onMouseEnter={() => setHeroUvHover(true)}
                  onMouseLeave={() => setHeroUvHover(false)}
                  onClick={() => setHeroUvHover((prev) => !prev)}
                >
                  <img
                    src={cutoutSrc}
                    alt="مضرب الناموس الكهربائي فولتا شيلد 2 في 1 مع قاعدة الشحن"
                    referrerPolicy="no-referrer"
                    className={`hero-racket-img${
                      !isCutoutReady ? ' is-precutout' : ''
                    }`}
                    id="hero-racket-img"
                    data-finish={finish}
                    width={600}
                    height={800}
                  />

                  <div
                    className="hero-uv-mesh"
                    aria-hidden="true"
                    style={{
                      left: `${(activeBounds.cx - activeBounds.rx) * 100}%`,
                      top: `${(activeBounds.cy - activeBounds.ry) * 100}%`,
                      width: `${activeBounds.rx * 200}%`,
                      height: `${activeBounds.ry * 200}%`,
                    }}
                  >
                    <div className="hero-uv-aura" />
                    <svg
                      className="hero-uv-svg"
                      viewBox="0 0 200 230"
                      preserveAspectRatio="none"
                      fill="none"
                    >
                      <defs>
                        <clipPath id="hero-uv-head-clip">
                          <rect
                            x="6"
                            y="6"
                            width="188"
                            height="218"
                            rx="74"
                            ry="84"
                          />
                        </clipPath>
                        <radialGradient
                          id="hero-uv-core-grad"
                          cx="50%"
                          cy="52%"
                          r="56%"
                        >
                          <stop
                            offset="0%"
                            stopColor="#93c5fd"
                            stopOpacity="0.58"
                          />
                          <stop
                            offset="48%"
                            stopColor="#3b82f6"
                            stopOpacity="0.34"
                          />
                          <stop
                            offset="86%"
                            stopColor="#4338ca"
                            stopOpacity="0.22"
                          />
                          <stop
                            offset="100%"
                            stopColor="#1d4ed8"
                            stopOpacity="0"
                          />
                        </radialGradient>
                      </defs>

                      <g clipPath="url(#hero-uv-head-clip)">
                        <rect
                          x="6"
                          y="6"
                          width="188"
                          height="218"
                          fill="url(#hero-uv-core-grad)"
                        />

                        {/* Inner perimeter UV diffuser ring */}
                        <rect
                          x="9"
                          y="9"
                          width="182"
                          height="212"
                          rx="71"
                          ry="81"
                          stroke="#60a5fa"
                          strokeWidth="3.5"
                          strokeOpacity="0.72"
                        />

                        {/* Curved optical UV glow tubes (cobalt aura + bright cyan-white core) */}
                        <path
                          d="M 65 8 Q 52 115 62 222"
                          stroke="#3b82f6"
                          strokeWidth="10"
                          strokeLinecap="round"
                          strokeOpacity="0.6"
                        />
                        <path
                          d="M 65 8 Q 52 115 62 222"
                          stroke="#e0f2fe"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />

                        <path
                          d="M 135 8 Q 148 115 138 222"
                          stroke="#3b82f6"
                          strokeWidth="10"
                          strokeLinecap="round"
                          strokeOpacity="0.6"
                        />
                        <path
                          d="M 135 8 Q 148 115 138 222"
                          stroke="#e0f2fe"
                          strokeWidth="3"
                          strokeLinecap="round"
                        />

                        <path
                          d="M 8 76 Q 100 100 192 76"
                          stroke="#3b82f6"
                          strokeWidth="9"
                          strokeLinecap="round"
                          strokeOpacity="0.58"
                        />
                        <path
                          d="M 8 76 Q 100 100 192 76"
                          stroke="#e0f2fe"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />

                        <path
                          d="M 12 148 Q 100 174 188 148"
                          stroke="#3b82f6"
                          strokeWidth="9"
                          strokeLinecap="round"
                          strokeOpacity="0.58"
                        />
                        <path
                          d="M 12 148 Q 100 174 188 148"
                          stroke="#e0f2fe"
                          strokeWidth="2.8"
                          strokeLinecap="round"
                        />

                        {/* Subtle 3000V micro-arc spark in center */}
                        <path
                          d="M 86 116 L 97 109 L 103 118 L 116 110"
                          stroke="#ffffff"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeOpacity="0.9"
                        />
                      </g>
                    </svg>
                  </div>
                </div>
              </div>
              <div className="product-shadow" ref={shadowRef} aria-hidden="true" />

              <div
                className="hero-swatches"
                role="radiogroup"
                aria-label="اختر اللون"
              >
                {HERO_FINISHES.map((key) => {
                  const meta = FINISH_META[key];
                  const isActive = finish === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      className={`swatch-btn${isActive ? ' is-active' : ''}`}
                      data-finish={key}
                      aria-checked={isActive}
                      aria-label={`لون ${meta.name}`}
                      onClick={() => selectFinish(key)}
                    >
                      <span
                        className="swatch-dot"
                        style={{ background: meta.dot }}
                      />
                      <span className="swatch-label">{meta.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="container">
            <div className="hero-spec-strip" aria-label="المواصفات الرئيسية">
              <div className="hero-spec-item">
                <span className="hero-spec-val">3000V</span>
                <span className="hero-spec-label">صعق فوري للبعوض</span>
              </div>
              <div className="hero-spec-item">
                <span className="hero-spec-val">365nm UV</span>
                <span className="hero-spec-label">إضاءة ليلية زرقاء جاذبة</span>
              </div>
              <div className="hero-spec-item">
                <span className="hero-spec-val">1200 mAh</span>
                <span className="hero-spec-label">شحن USB سريع وقاعدة ثابتة</span>
              </div>
              <div className="hero-spec-item">
                <span className="hero-spec-val">24–48h</span>
                <span className="hero-spec-label">توصيل مجاني لجميع مدن المغرب</span>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Pinned 4-Angle Environmental Showcase */}
        <section id="showcase" ref={showcaseRef} className="showcase-pin">
          <div className="showcase-viewport" id="showcase-viewport">
            <div className="showcase-frames" id="showcase-frames">
              {SHOWCASE_STAGES.map((stage, i) => (
                <figure
                  key={stage.title}
                  ref={(el: HTMLElement | null) => {
                    frameRefs.current[i] = el;
                  }}
                  className={`showcase-frame${i === 0 ? ' is-active' : ''}`}
                  data-index={i}
                >
                  <img
                    src={stage.src}
                    alt={stage.alt}
                    referrerPolicy="no-referrer"
                    className="showcase-img"
                  />
                </figure>
              ))}
            </div>

            <div className="showcase-hud">
              <div
                className={`showcase-caption${captionBlur ? ' is-blurring' : ''}`}
                id="showcase-caption"
              >
                <h2 className="caption-title" id="caption-title">
                  {SHOWCASE_STAGES[activeStage].title}
                </h2>
                <p className="caption-sub" id="caption-sub">
                  {SHOWCASE_STAGES[activeStage].sub}
                </p>
              </div>

              <div
                className="showcase-dots"
                role="tablist"
                aria-label="زوايا العرض"
              >
                {SHOWCASE_STAGES.map((stage, i) => (
                  <button
                    key={stage.title}
                    type="button"
                    role="tab"
                    aria-selected={activeStage === i}
                    className={`stage-dot${activeStage === i ? ' is-active' : ''}`}
                    aria-label={`زاوية ${i + 1}`}
                    onClick={() => selectStage(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Interactive Day/Night Dual-Mode Comparison Slider */}
        <section id="modes" className="modes-section">
          <div className="container modes-grid">
            <div
              className="comparison-wrap"
              ref={compWrapRef}
              id="comparison-wrap"
              onPointerDown={handleCompPointerDown}
              onPointerMove={handleCompPointerMove}
              onPointerUp={handleCompPointerUp}
              onPointerCancel={handleCompPointerUp}
            >
              <div className="comparison-layer comparison-uv">
                <img
                  src={bedroomUvAlignedImg}
                  alt="مضرب فولتا شيلد في وضع المصيدة الليلية UV مضاءً باللون البنفسجي في غرفة النوم"
                  referrerPolicy="no-referrer"
                  className="comparison-img"
                />
              </div>

              <div
                className="comparison-layer comparison-manual"
                id="comparison-manual"
                style={{
                  clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                  transition: splitAnimate
                    ? 'clip-path 380ms var(--ease-out)'
                    : 'none',
                }}
              >
                <img
                  src={bedroomDayAlignedImg}
                  alt="مضرب فولتا شيلد في الإضاءة النهارية على طاولة السرير"
                  referrerPolicy="no-referrer"
                  className="comparison-img"
                />
              </div>

              <span
                className="comp-label comp-label-day"
                style={{ opacity: splitPct < 14 ? 0 : 1 }}
              >
                الإضاءة النهارية
              </span>
              <span
                className="comp-label comp-label-uv"
                style={{ opacity: splitPct > 86 ? 0 : 1 }}
              >
                المصيدة الليلية UV
              </span>

              <div
                className={`comparison-handle${
                  splitPct <= 2 || splitPct >= 98 ? ' is-edge' : ''
                }`}
                id="comparison-handle"
                role="slider"
                tabIndex={0}
                aria-label="المقارنة بين الوضع النهاري ووضع المصيدة الليلية UV"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPct)}
                style={{
                  left: `clamp(22px, ${splitPct}%, calc(100% - 22px))`,
                  transition: splitAnimate
                    ? 'left 380ms var(--ease-out)'
                    : 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') updateSplit(splitPct - 8, true);
                  if (e.key === 'ArrowRight') updateSplit(splitPct + 8, true);
                }}
              >
                <div className="handle-line" />
                <div className="handle-knob">
                  <svg
                    width="19"
                    height="19"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <polyline
                      points="176 144 208 176 176 208"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="48"
                      y1="176"
                      x2="208"
                      y2="176"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="80 112 48 80 80 48"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="208"
                      y1="80"
                      x2="48"
                      y2="80"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="modes-copy">
              <span className="section-kicker">
                <span className="section-kicker-num">01</span>
                <span aria-hidden="true">·</span>
                <span>أوضاع التشغيل</span>
              </span>
              <h2 className="section-title">صيد يدوي أو مصيدة ليلية تلقائية.</h2>
              <p className="section-sub">
                انتقل من القضاء اليدوي الفوري بقوة 3000 فولت نهاراً إلى مصيدة
                الأشعة فوق البنفسجية الهادئة على قاعدة الشحن طوال الليل.
              </p>

              <div
                className="segmented-control"
                role="tablist"
                aria-label="أوضاع التشغيل"
              >
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct >= 98 ? ' is-active' : ''}`}
                  aria-selected={splitPct >= 98}
                  onClick={() => updateSplit(100, true)}
                >
                  الوضع اليدوي
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct <= 2 ? ' is-active' : ''}`}
                  aria-selected={splitPct <= 2}
                  onClick={() => updateSplit(0, true)}
                >
                  المصيدة الليلية UV
                </button>
              </div>

              <div className="mode-metrics">
                <div className="metric-item">
                  <span className="metric-value">3000V</span>
                  <span className="metric-label">قوة الشبكة الفورية</span>
                </div>
                <div className="metric-item">
                  <span className="metric-value">1200 mAh</span>
                  <span className="metric-label">بطارية ليثيوم قابلة للشحن</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: Asymmetric 3-Tile Editorial Bento */}
        <section id="craft" className="bento-section">
          <div className="container">
            <div className="section-header-stack">
              <span className="section-kicker">
                <span className="section-kicker-num">02</span>
                <span aria-hidden="true">·</span>
                <span>الهندسة والأمان</span>
              </span>
              <h2 className="section-title">مصمم لليالٍ هادئة وآمنة.</h2>
            </div>

            <div className="bento-grid" ref={bentoGridRef}>
              <article className="bento-tile bento-tall reveal-tile">
                <img
                  src={macroMeshArcImg}
                  alt="شبكة كهربائية ثلاثية الطبقات بقوة 3000 فولت"
                  referrerPolicy="no-referrer"
                  className="bento-img"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">شبكة أمان ثلاثية الطبقات</h3>
                  <p className="bento-sub">
                    شبكة داخلية بقوة 3000 فولت محمية بطبقتين خارجيتين لمنع الصعق
                    عند اللمس العرضي
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-top reveal-tile">
                <img
                  src={moroccoTerraceImg}
                  alt="مضرب فولتا شيلد في تراس رياضي مغربي مشمس"
                  referrerPolicy="no-referrer"
                  className="bento-img"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">قاعدة شحن وحضور أنيق</h3>
                  <p className="bento-sub">
                    تصميم عمودي ثابت يلائم ديكور المنزل المغربي ويشحن عبر USB
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-bottom reveal-tile">
                <canvas
                  ref={specsCanvasRef}
                  id="specs-gl-canvas"
                  className="specs-canvas"
                  aria-hidden="true"
                />
                <div className="bento-footer bento-footer-specs">
                  <div>
                    <h3 className="bento-title">3000 فولت</h3>
                    <p className="bento-sub">قفل أمان مزدوج للأطفال</p>
                  </div>
                  <span className="spec-readout">1200 mAh · USB</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 4.5: Moroccan Customer Reviews & Testimonials */}
        <section id="reviews" className="reviews-section">
          <div className="container">
            <div className="reviews-header">
              <div>
                <span className="section-kicker">
                  <span className="section-kicker-num">03</span>
                  <span aria-hidden="true">·</span>
                  <span>آراء الزبناء</span>
                </span>
                <h2 className="section-title">تجارب زبنائنا في المغرب.</h2>
                <p className="reviews-summary">
                  <span className="reviews-score">4.9 / 5</span>
                  <span aria-hidden="true">·</span>
                  <span>142 تقييماً مؤكداً</span>
                  <span aria-hidden="true">·</span>
                  <span>الدار البيضاء والرباط ومراكش وطنجة</span>
                </p>
              </div>

              <div
                className="reviews-filters"
                role="tablist"
                aria-label="تصفية آراء الزبناء"
              >
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${reviewFilter === 'all' ? ' is-active' : ''}`}
                  aria-selected={reviewFilter === 'all'}
                  onClick={() => setReviewFilter('all')}
                >
                  الكل
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${reviewFilter === 'uv' ? ' is-active' : ''}`}
                  aria-selected={reviewFilter === 'uv'}
                  onClick={() => setReviewFilter('uv')}
                >
                  الوضع الليلي UV
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${reviewFilter === 'daily' ? ' is-active' : ''}`}
                  aria-selected={reviewFilter === 'daily'}
                  onClick={() => setReviewFilter('daily')}
                >
                  الاستعمال اليومي
                </button>
              </div>
            </div>

            <div className="reviews-grid">
              {filteredReviews.map((review) => (
                <article key={review.id} className="review-card">
                  <div className="review-top">
                    <div
                      className="review-rating-wrap"
                      aria-label={`التقييم ${review.rating} من 5`}
                    >
                      <span className="review-stars" aria-hidden="true">
                        {[0, 1, 2, 3, 4].map((starIdx) => (
                          <svg
                            key={starIdx}
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                          >
                            <path d="M12 2.5l2.93 5.94 6.56.95-4.74 4.62 1.12 6.53L12 17.46l-5.87 3.08 1.12-6.53L2.51 9.39l6.56-.95L12 2.5z" />
                          </svg>
                        ))}
                      </span>
                      <span className="review-score-num">{review.rating}</span>
                    </div>
                    <span className="review-verified">طلب مؤكد</span>
                  </div>

                  <p className="review-quote">«{review.quote}»</p>

                  <div className="review-author">
                    <span className="review-name">{review.name}</span>
                    <span className="review-meta">
                      {review.city} · {review.pack}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 5: Interactive Finish & Pack Configurator + COD / WhatsApp Order */}
        <section id="order" className="order-section">
          <div className="container order-grid">
            <div
              className="order-stage-shell"
              data-uv={orderViewMode === '3d' && modelUvMode ? 'true' : 'false'}
            >
              <div className="order-preview" id="order-preview">
                {orderViewMode === '3d' ? (
                  <>
                    <div
                      ref={order3dMountRef}
                      className="order-3d-mount"
                      aria-label="نموذج ثلاثي الأبعاد تفاعلي لمضرب فولتا شيلد"
                    />
                    <span className="order-drag-hint">اسحب للتدوير 360°</span>
                  </>
                ) : (
                  <>
                    <div className="order-plinth" aria-hidden="true" />
                    <img
                      src={cutoutSrc}
                      alt="معاينة مضرب فولتا شيلد 2 في 1 حسب اللون والعرض المختار"
                      referrerPolicy="no-referrer"
                      className={`order-racket-img${
                        !isCutoutReady ? ' is-precutout' : ''
                      }`}
                      id="order-racket-img"
                      data-finish={finish}
                      width={600}
                      height={800}
                      style={{ transform: `scale(${activeScale})` }}
                    />
                  </>
                )}
              </div>

              <div
                className="order-control-bar"
                role="toolbar"
                aria-label="أدوات معاينة المنتج"
              >
                <div className="hud-group-views">
                  <button
                    type="button"
                    className={`hud-pill-btn${
                      orderViewMode === '3d' ? ' is-active' : ''
                    }`}
                    onClick={() => setOrderViewMode('3d')}
                  >
                    مجسم 360°
                  </button>
                  <button
                    type="button"
                    className={`hud-pill-btn${
                      orderViewMode === 'studio' ? ' is-active' : ''
                    }`}
                    onClick={() => setOrderViewMode('studio')}
                  >
                    الاستوديو
                  </button>
                </div>

                {orderViewMode === '3d' && (
                  <div className="hud-group-tools">
                    <button
                      type="button"
                      className={`hud-pill-btn is-uv${
                        modelUvMode ? ' is-active' : ''
                      }`}
                      aria-pressed={modelUvMode}
                      onClick={() => setModelUvMode((prev) => !prev)}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M13 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13 2Z"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />
                      </svg>
                      ضوء UV الأزرق
                    </button>
                    <button
                      type="button"
                      className={`hud-pill-btn${
                        modelExploded ? ' is-active' : ''
                      }`}
                      aria-pressed={modelExploded}
                      onClick={() => setModelExploded((prev) => !prev)}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M12 3L3 8L12 13L21 8L12 3Z"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M3 16L12 21L21 16"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      تفكيك الطبقات
                    </button>
                    <button
                      type="button"
                      className="hud-pill-btn"
                      onClick={() => racket3dCtrlRef.current?.resetCamera()}
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 12a9 9 0 1 0 3-6.7L3 8"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M3 3v5h5"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      إعادة الضبط
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="order-panel">
              <span className="section-kicker">
                <span className="section-kicker-num">04</span>
                <span aria-hidden="true">·</span>
                <span>صمّم طلبك</span>
              </span>
              <h2 className="section-title">فولتا شيلد 2 في 1</h2>
              <div className="order-price-row">
                <p className="order-price" id="order-price">
                  {price} درهم
                </p>
                <span className="order-shipping-note">
                  توصيل مجاني · الدفع عند الاستلام
                </span>
              </div>

              <div className="config-group">
                <span className="config-label">اللون</span>
                <div className="option-row" id="order-finish-row">
                  {HERO_FINISHES.map((key) => {
                    const meta = FINISH_META[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`pill-option${
                          finish === key ? ' is-active' : ''
                        }`}
                        onClick={() => selectFinish(key)}
                      >
                        <span
                          className="dot"
                          style={{ background: meta.dot }}
                        />
                        {meta.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="config-group">
                <span className="config-label">اختر العرض</span>
                <div className="option-row" id="order-pack-row">
                  {PACK_OPTIONS.map((opt) => (
                    <button
                      key={opt.pack}
                      type="button"
                      className={`pill-option${
                        pack === opt.pack ? ' is-active' : ''
                      }`}
                      onClick={() => {
                        selectPack(opt.pack, opt.price);
                      }}
                    >
                      {opt.pack}
                    </button>
                  ))}
                </div>
              </div>

              <div className="spec-list">
                <div className="spec-row">
                  <span className="spec-key">قوة الصعق</span>
                  <span className="spec-val">3000 فولت · شبكة ثلاثية آمنة</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">أوضاع التشغيل</span>
                  <span className="spec-val">صيد يدوي + مصيدة ليلية UV</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">البطارية</span>
                  <span className="spec-val">1200 مللي أمبير · شحن USB</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">التوصيل بالمغرب</span>
                  <span className="spec-val">مجاني خلال 24–48 ساعة · الدفع عند الاستلام</span>
                </div>
              </div>

              <div className="order-cta-stack">
                <button
                  type="button"
                  className="btn btn-primary btn-full magnetic-btn"
                  id="add-to-bag-btn"
                  onClick={addToBag}
                >
                  <span className="btn-label" id="add-to-bag-label">
                    أطلب الآن — الدفع عند الاستلام ({price} درهم)
                  </span>
                </button>

                <a
                  href={quickWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-full"
                  id="direct-whatsapp-btn"
                >
                  طلب سريع عبر واتساب
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-brand">فولتا المغرب</span>
          <span className="footer-tag">توصيل مجاني · الدفع عند الاستلام</span>
          <span className="footer-copy">© 2026 فولتا</span>
        </div>
      </footer>

      {/* Slide-Over COD & WhatsApp Order Drawer */}
      <div
        className="drawer-backdrop"
        id="drawer-backdrop"
        hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className="bag-drawer"
        id="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        hidden={!drawerOpen}
      >
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            {confirmedOrder ? 'تأكيد الطلب' : 'سلة الطلب — الدفع عند الاستلام'}
          </h2>
          <button
            type="button"
            className="icon-btn"
            id="drawer-close"
            aria-label="إغلاق سلة الطلب"
            onClick={() => setDrawerOpen(false)}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 256 256"
              fill="none"
              aria-hidden="true"
            >
              <line
                x1="200"
                y1="56"
                x2="56"
                y2="200"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <line
                x1="200"
                y1="200"
                x2="56"
                y2="56"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="drawer-body" id="drawer-body">
          {confirmedOrder ? (
            <div className="cod-receipt" id="cod-receipt">
              <div>
                <h3 className="cod-receipt-title">
                  تم استلام طلبك #{confirmedOrder.orderNumber}
                </h3>
                <p className="cod-receipt-sub">
                  جاري تجهيز الشحنة إلى {confirmedOrder.city}. اضغط الزر أسفله
                  لإرسال طلبك مباشرة عبر واتساب لتسريع التأكيد والتوصيل.
                </p>
              </div>

              <div className="cod-receipt-rows">
                <div className="spec-row">
                  <span className="spec-key">الاسم</span>
                  <span className="spec-val">{confirmedOrder.name}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">الهاتف</span>
                  <span className="spec-val">{confirmedOrder.phone}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">المدينة والعنوان</span>
                  <span className="spec-val">
                    {confirmedOrder.city} — {confirmedOrder.address}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">المنتج</span>
                  <span className="spec-val">
                    {confirmedOrder.items
                      .map(
                        (it) =>
                          `${it.pack} (${FINISH_META[it.finish].name}) × ${it.qty}`
                      )
                      .join('، ')}
                  </span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">المجموع عند الاستلام</span>
                  <span className="spec-val">{confirmedOrder.total} درهم (توصيل مجاني)</span>
                </div>
              </div>

              <a
                href={confirmedOrder.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-full"
                id="confirmed-whatsapp-link"
              >
                أرسل الطلب عبر واتساب الآن
              </a>

              <button
                type="button"
                className="btn btn-ghost btn-full"
                onClick={() => {
                  setConfirmedOrder(null);
                  setDrawerOpen(false);
                }}
              >
                العودة للتسوق
              </button>
            </div>
          ) : (
            <>
              <div
                className="drawer-empty"
                id="drawer-empty"
                hidden={bag.length > 0}
              >
                <p>سلة الطلب فارغة حالياً.</p>
                <a
                  href="#order"
                  className="btn btn-primary btn-sm"
                  id="drawer-empty-cta"
                  onClick={() => setDrawerOpen(false)}
                >
                  اختر عرضك الآن
                </a>
              </div>

              <div
                className="drawer-items"
                id="drawer-items"
                hidden={bag.length === 0}
              >
                {bag.map((item, idx) => (
                  <div key={`${item.finish}-${item.pack}`} className="bag-item">
                    <img
                      src={cutoutsByFinish[item.finish].resolvedSrc}
                      alt="فولتا شيلد"
                      referrerPolicy="no-referrer"
                      className={`bag-item-thumb${
                        !cutoutsByFinish[item.finish].isCutoutReady
                          ? ' is-precutout'
                          : ''
                      }`}
                      data-finish={item.finish}
                    />
                    <div className="bag-item-info">
                      <div className="bag-item-name">فولتا شيلد 2 في 1</div>
                      <div className="bag-item-meta">
                        {FINISH_META[item.finish].name} · {item.pack} (
                        {item.price} درهم)
                      </div>
                      <div className="bag-qty-row">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="إنقاص الكمية"
                          onClick={() => updateBagQty(idx, -1)}
                        >
                          -
                        </button>
                        <span className="bag-qty">{item.qty}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="زيادة الكمية"
                          onClick={() => updateBagQty(idx, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <form
                  id="cod-order-form"
                  className="cod-form"
                  onSubmit={handleCodSubmit}
                  noValidate
                >
                  <div className="cod-form-title">
                    معلومات التوصيل بالمغرب (الدفع عند الاستلام)
                  </div>

                  <div className="cod-field">
                    <label htmlFor="cod-name" className="cod-label">
                      الاسم الكامل
                    </label>
                    <input
                      id="cod-name"
                      type="text"
                      autoComplete="name"
                      className="cod-input"
                      placeholder="مثال: يوسف بنعلي"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="cod-field">
                    <label htmlFor="cod-phone" className="cod-label">
                      رقم الهاتف (واتساب)
                    </label>
                    <input
                      id="cod-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      className="cod-input cod-input-ltr"
                      placeholder="06 12 34 56 78"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      required
                    />
                  </div>

                  <div className="cod-field">
                    <label htmlFor="cod-city" className="cod-label">
                      المدينة
                    </label>
                    <select
                      id="cod-city"
                      className="cod-input"
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                    >
                      {MOROCCO_CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="cod-field">
                    <label htmlFor="cod-address" className="cod-label">
                      العنوان أو الحي
                    </label>
                    <input
                      id="cod-address"
                      type="text"
                      autoComplete="street-address"
                      className="cod-input"
                      placeholder="مثال: المعاريف، شارع الزرقطوني"
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      required
                    />
                  </div>

                  {formError && (
                    <p className="cod-error" role="alert">
                      {formError}
                    </p>
                  )}
                </form>
              </div>
            </>
          )}
        </div>

        <div
          className="drawer-footer"
          id="drawer-footer"
          hidden={bag.length === 0 || confirmedOrder !== null}
        >
          <div className="drawer-summary-lines">
            <div className="drawer-sub-row">
              <span>التوصيل</span>
              <span>مجاني لجميع المدن</span>
            </div>
            <div className="drawer-total-row">
              <span>المجموع عند الاستلام</span>
              <span className="drawer-total" id="drawer-total">
                {totalPrice} درهم
              </span>
            </div>
          </div>

          <button
            type="submit"
            form="cod-order-form"
            className="btn btn-primary btn-full"
            id="checkout-btn"
          >
            تأكيد الطلب (الدفع عند الاستلام)
          </button>

          <a
            href={drawerWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp btn-full"
            id="drawer-whatsapp-btn"
          >
            إرسال مباشر عبر واتساب
          </a>
        </div>
      </aside>
    </>
  );
}
