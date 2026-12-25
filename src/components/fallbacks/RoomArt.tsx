/**
 * Built-in vector art for the living-room decor slots. Shown until matching
 * PNGs are dropped into `public/assets/room/...` (see artManifest.ts).
 */
import { ArcyDrivePoster, AstoriaFishermenPoster, AstoriaSeaLionsPoster, ChristmasCarolPoster, DingoPoster, DjoPoster, FlipturnPoster, HippoCampusPoster, LurayPoster, XrayAnklePoster, XrayElbowPoster, ZenonPoster } from './PostersV18';
import { BlueCrabPoster, BlueCrabTopper, ChargerTopper, CybertruckTopper, GoldenBeachPoster, GoldenPoster, GoldenTopper, MississippiPoster, OleMissPoster, TeslaChargePoster, TeslaCoastPoster, TeslaCyberPoster, TeslaSedanTopper, TeslaSpacePoster } from './PersonalArt';
import { OrchidArt, PeteArt, VaseThumbArt } from './PlantsArt';
import type { AlaniId, LavaId, PosterId, TopperArtId } from '@/config/artManifest';
import { useId } from 'react';
import { ALANI_FLAVORS, LAVA_COLORS } from '@/config/decorCatalog';
import { AlaniCanShape, CanShadeDef } from './shapes';
import { PolaroidTopper, HaystackFrameTopper, ChryslerTopper, TillamookCartonTopper } from './ToppersMore';
import { TwilightPoster, NoahKahnPoster, RedRocksPoster, AlaniPoster, HaystackPoster, ChapmanPoster, ChryslerPoster, TillamookPoster, WallaceGromitPoster, VetterPoster, SlaughterhousePoster } from './PostersMore';
import { SagradaPoster, ParkGuellPoster, GothicPoster, AlcazarPoster, FlamencoPoster, SevillaCathedralPoster, BetisPoster, DouroPoster, PortoBridgesPoster, NataPoster, TramPoster, SardinesPoster } from './PostersTravel';
import { SleepyMonkPoster, MonkRoastPoster, TillamookScoopPoster, WaluigiTimePoster, JurassicAmberPoster, NewMoonPoster, EclipsePoster, BreakingDawnPoster, BrooklynPoster, LindustriePoster, NewYearPoster, MtBachelorPoster } from './PostersVariants';
import { SkyFlowersPoster, BalloonDayPoster, FryCookPoster, ImaginationPoster, JellyfishPoster, EmployeePoster, WeeniePoster, SpitoonPoster, PineapplePoster, GoofyGooberPoster, PatrickPoster } from './PostersSponge';
import { PizzaBoxTopper, MonkCupTopper, SardinesTopper, NewYearTopper, SlaughterhouseTopper } from './ToppersTreats';
import { BeaniesTopper, CameraTopper, DinosTopper, GameCubeTopper, XmasTreeTopper } from './ToppersArt';
import { MarioKartPoster } from './PostersKart';
import { WaluigiTopper, ShyGuyTopper, MarioKartTopper, BananaTopper } from './ToppersMario';
import { SnowGlobeTopper, SnowGlobeVillageTopper } from './ToppersHoliday';
import { BabyGoatsPoster, ChristmasPoster, DkJamboreePoster, JurassicParkPoster, MarioBrosPoster, MarioPartyPoster, Poster487, SonicPoster, WaluigiPoster } from './PostersArt';

export { StringPhotoArt, WallStringArt } from './DecorThumbs';

/** Unique, selector-safe SVG id prefix (duplicate ids break gradients in hidden copies). */
export function useSvgId(): string {
  return 'se' + useId().replace(/[^a-zA-Z0-9]/g, '');
}

const full = { width: '100%', height: '100%', display: 'block' } as const;

export function PosterArt({ id }: { id: PosterId }) {
  const u = useSvgId();
  switch (id) {
    case 'poster-christmas':
      return <ChristmasPoster u={u} />;
    case 'poster-flipturn':
      return <FlipturnPoster u={u} />;
    case 'poster-arcy-drive':
      return <ArcyDrivePoster u={u} />;
    case 'poster-djo':
      return <DjoPoster u={u} />;
    case 'poster-hippo-campus':
      return <HippoCampusPoster />;
    case 'poster-dingo':
      return <DingoPoster />;
    case 'poster-xray-elbow':
      return <XrayElbowPoster u={u} />;
    case 'poster-xray-ankle':
      return <XrayAnklePoster u={u} />;
    case 'poster-christmas-carol':
      return <ChristmasCarolPoster u={u} />;
    case 'poster-astoria-fishermen':
      return <AstoriaFishermenPoster />;
    case 'poster-astoria-sealions':
      return <AstoriaSeaLionsPoster u={u} />;
    case 'poster-luray':
      return <LurayPoster u={u} />;
    case 'poster-zenon':
      return <ZenonPoster u={u} />;
    case 'poster-tesla-coast':
      return <TeslaCoastPoster u={u} />;
    case 'poster-tesla-cybertruck':
      return <TeslaCyberPoster />;
    case 'poster-tesla-charge':
      return <TeslaChargePoster />;
    case 'poster-tesla-space':
      return <TeslaSpacePoster u={u} />;
    case 'poster-golden':
      return <GoldenPoster />;
    case 'poster-golden-beach':
      return <GoldenBeachPoster />;
    case 'poster-mississippi':
      return <MississippiPoster />;
    case 'poster-ole-miss':
      return <OleMissPoster />;
    case 'poster-blue-crab':
      return <BlueCrabPoster u={u} />;
    case 'poster-mario-bros':
      return <MarioBrosPoster />;
    case 'poster-sonic':
      return <SonicPoster u={u} />;
    case 'poster-baby-goats':
      return <BabyGoatsPoster />;
    case 'poster-mario-party':
      return <MarioPartyPoster u={u} />;
    case 'poster-waluigi':
      return <WaluigiPoster />;
    case 'poster-dk-jamboree':
      return <DkJamboreePoster u={u} />;
    case 'poster-jurassic-park':
      return <JurassicParkPoster u={u} />;
    case 'poster-487':
      return <Poster487 />;
    case 'poster-twilight':
      return <TwilightPoster u={u} />;
    case 'poster-noah-kahn':
      return <NoahKahnPoster />;
    case 'poster-red-rocks':
      return <RedRocksPoster u={u} />;
    case 'poster-alani':
      return <AlaniPoster u={u} />;
    case 'poster-haystack':
      return <HaystackPoster u={u} />;
    case 'poster-chapman':
      return <ChapmanPoster />;
    case 'poster-chrysler':
      return <ChryslerPoster u={u} />;
    case 'poster-tillamook':
      return <TillamookPoster />;
    case 'poster-wallace-gromit':
      return <WallaceGromitPoster />;
    case 'poster-bcn-sagrada':
      return <SagradaPoster u={u} />;
    case 'poster-bcn-guell':
      return <ParkGuellPoster u={u} />;
    case 'poster-bcn-gothic':
      return <GothicPoster u={u} />;
    case 'poster-svq-alcazar':
      return <AlcazarPoster />;
    case 'poster-svq-flamenco':
      return <FlamencoPoster />;
    case 'poster-svq-cathedral':
      return <SevillaCathedralPoster u={u} />;
    case 'poster-svq-betis':
      return <BetisPoster />;
    case 'poster-porto-douro':
      return <DouroPoster u={u} />;
    case 'poster-porto-bridges':
      return <PortoBridgesPoster u={u} />;
    case 'poster-lisbon-nata':
      return <NataPoster />;
    case 'poster-lisbon-tram':
      return <TramPoster u={u} />;
    case 'poster-sardines':
      return <SardinesPoster />;
    case 'poster-monk-sleepy':
      return <SleepyMonkPoster />;
    case 'poster-monk-roast':
      return <MonkRoastPoster />;
    case 'poster-tillamook-scoop':
      return <TillamookScoopPoster />;
    case 'poster-waluigi-time':
      return <WaluigiTimePoster />;
    case 'poster-mario-kart':
      return <MarioKartPoster />;
    case 'poster-jurassic-amber':
      return <JurassicAmberPoster u={u} />;
    case 'poster-new-moon':
      return <NewMoonPoster />;
    case 'poster-eclipse':
      return <EclipsePoster />;
    case 'poster-breaking-dawn':
      return <BreakingDawnPoster />;
    case 'poster-nyc-brooklyn':
      return <BrooklynPoster u={u} />;
    case 'poster-nyc-lindustrie':
      return <LindustriePoster />;
    case 'poster-newyear':
      return <NewYearPoster />;
    case 'poster-mt-bachelor':
      return <MtBachelorPoster u={u} />;
    case 'poster-sb-flowers':
      return <SkyFlowersPoster />;
    case 'poster-sb-balloon':
      return <BalloonDayPoster />;
    case 'poster-sb-frycook':
      return <FryCookPoster />;
    case 'poster-sb-imagination':
      return <ImaginationPoster />;
    case 'poster-sb-jellyfish':
      return <JellyfishPoster />;
    case 'poster-bb-employee':
      return <EmployeePoster />;
    case 'poster-bb-weenie':
      return <WeeniePoster />;
    case 'poster-bb-spitoon':
      return <SpitoonPoster />;
    case 'poster-bb-pineapple':
      return <PineapplePoster />;
    case 'poster-bb-goofy':
      return <GoofyGooberPoster />;
    case 'poster-sb-patrick':
      return <PatrickPoster />;
    case 'poster-slaughterhouse':
      return <SlaughterhousePoster />;
    case 'poster-vetter':
      return <VetterPoster />;
    case 'poster-right-1':
      return (
        <svg viewBox="0 0 120 160" style={full} preserveAspectRatio="xMidYMid slice">
          <rect width="120" height="160" fill="#ff8fb8" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M0 ${20 + i * 20} q15 -8 30 0 t30 0 t30 0 t30 0`} stroke="#ffd1e3" strokeWidth="3" fill="none" />
          ))}
          <g transform="translate(60 74)">
            <path d="M0 -34c22 0 34 12 30 30-4 20-18 36-30 40-12-4-26-20-30-40-4-18 8-30 30-30z" fill="#ff2d55" stroke="#7a0f2d" strokeWidth="2.5" />
            {[
              [-14, -14],
              [0, -18],
              [14, -14],
              [-18, 0],
              [-6, -4],
              [8, -4],
              [18, 0],
              [-10, 10],
              [4, 12],
              [14, 8],
              [-2, 24],
            ].map(([x, y], i) => (
              <ellipse key={i} cx={x} cy={y} rx="1.6" ry="2.4" fill="#ffe66d" />
            ))}
            <path d="M-16 -32c6-10 12-12 16-6 4-6 10-4 16 6-8-2-12 0-16 4-4-4-8-6-16-4z" fill="#3fbf6a" stroke="#1d6b3a" strokeWidth="2" />
            <path d="M8 -6l-12 18h9l-5 16 14-21h-9l6-13z" fill="#fff35c" stroke="#7a0f2d" strokeWidth="1.5" strokeLinejoin="round" />
          </g>
          <rect x="10" y="128" width="100" height="22" rx="4" fill="#7a0f2d" />
          <text x="60" y="143.5" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="10.5" fill="#ffd1e3">
            STRAWBERRY WAVE
          </text>
        </svg>
      );
  }
}

/** Alani Nu can art for one flavor (25×50, 1:2). */
export function AlaniCanArt({ id, empty }: { id: AlaniId; empty?: boolean }) {
  const f = ALANI_FLAVORS.find((x) => x.id === id) ?? ALANI_FLAVORS[0];
  const shade = `${useSvgId()}-can`;
  return (
    <svg viewBox="0 0 25 50" style={full}>
      <defs>
        <CanShadeDef id={shade} />
      </defs>
      <AlaniCanShape body={f.body} band={f.band} flavor={f.flavor} shade={shade} empty={empty} />
    </svg>
  );
}

function LavaLamp({ u, color }: { u: string; color: LavaId }) {
  const c = LAVA_COLORS.find((x) => x.id === color) ?? LAVA_COLORS[0];
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <defs>
        <linearGradient id={`${u}-lava-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.glass[0]} />
          <stop offset="1" stopColor={c.glass[1]} />
        </linearGradient>
        <clipPath id={`${u}-lava-clip`}>
          <path d="M40 18h20l10 54H30z" />
        </clipPath>
      </defs>
      <path d="M42 4h16l2 14H40z" fill="#9aa0ad" />
      <path d="M40 18h20l10 54H30z" fill={`url(#${u}-lava-glass)`} />
      <g clipPath={`url(#${u}-lava-clip)`}>
        <circle cx="46" cy="60" r="7" fill={c.wax[0]}>
          <animate attributeName="cy" values="64;30;64" dur="7s" repeatCount="indefinite" />
        </circle>
        <circle cx="56" cy="40" r="5" fill={c.wax[0]}>
          <animate attributeName="cy" values="30;62;30" dur="9s" repeatCount="indefinite" />
        </circle>
        <circle cx="50" cy="70" r="9" fill={c.wax[1]} />
      </g>
      <path d="M44 22l-6 44" stroke="#fff" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
      <path d="M30 72h40l6 24H24z" fill="#9aa0ad" />
      <path d="M30 72h40l1.5 6h-43z" fill="#c4c9d3" />
    </svg>
  );
}

export function TopperArt({ id, lava = 'pink' }: { id: TopperArtId; lava?: LavaId }) {
  const u = useSvgId();
  switch (id) {
    case 'topper-xmas-tree':
      return <XmasTreeTopper />;
    case 'topper-camera':
      return <CameraTopper u={u} />;
    case 'topper-polaroid':
      return <PolaroidTopper />;
    case 'topper-dinos':
      return <DinosTopper />;
    case 'topper-beanies':
      return <BeaniesTopper />;
    case 'topper-gamecube':
      return <GameCubeTopper />;
    case 'topper-haystack':
      return <HaystackFrameTopper u={u} />;
    case 'topper-chrysler':
      return <ChryslerTopper />;
    case 'topper-tillamook':
      return <TillamookCartonTopper />;
    case 'topper-pizza':
      return <PizzaBoxTopper />;
    case 'topper-monk-cup':
      return <MonkCupTopper />;
    case 'topper-sardines':
      return <SardinesTopper />;
    case 'topper-newyear':
      return <NewYearTopper />;
    case 'topper-slaughterhouse':
      return <SlaughterhouseTopper />;
    case 'topper-waluigi':
      return <WaluigiTopper />;
    case 'topper-shy-guy':
      return <ShyGuyTopper />;
    case 'topper-mario-kart':
      return <MarioKartTopper />;
    case 'topper-banana':
      return <BananaTopper />;
    case 'topper-snowglobe-26':
      return <SnowGlobeTopper u={u} />;
    case 'topper-snowglobe-village-26':
      return <SnowGlobeVillageTopper u={u} />;
    case 'topper-vase':
      return <VaseThumbArt />;
    case 'topper-orchid':
      return <OrchidArt growth={60} />;
    case 'topper-tesla':
      return <TeslaSedanTopper />;
    case 'topper-cybertruck':
      return <CybertruckTopper />;
    case 'topper-supercharger':
      return <ChargerTopper />;
    case 'topper-golden':
      return <GoldenTopper />;
    case 'topper-blue-crab':
      return <BlueCrabTopper />;
    case 'topper-pete':
      return <PeteArt />;
    case 'topper-2':
      return <LavaLamp u={u} color={lava} />;
    case 'topper-1':
      return (
        <svg viewBox="0 0 100 100" style={full}>
          <line x1="50" y1="80" x2="16" y2="10" stroke="#c9ccd6" strokeWidth="3" strokeLinecap="round" />
          <line x1="50" y1="80" x2="86" y2="14" stroke="#c9ccd6" strokeWidth="3" strokeLinecap="round" />
          <circle cx="16" cy="10" r="4.5" fill="#ff3d6e" />
          <circle cx="86" cy="14" r="4.5" fill="#ff3d6e" />
          <path d="M24 100c0-18 12-28 26-28s26 10 26 28z" fill="#2c2833" />
          <path d="M30 92c2-10 10-15 20-15" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="3" fill="none" strokeLinecap="round" />
          <rect x="44" y="84" width="12" height="5" rx="2" fill="#4b4654" />
        </svg>
      );
  }
}
