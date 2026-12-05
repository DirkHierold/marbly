import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Moon, Play, RotateCcw, Smartphone, Sun, Trophy, type LucideIcon } from 'lucide-react';

import { Game, type GameStatus } from './Game';
import { useTheme } from '@/components/theme-provider';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useThemeColorMeta } from '@/hooks/use-theme-color-meta';
import { cn } from '@/lib/utils';

type Screen = {
  icon: LucideIcon;
  iconClass: string;
  title: string;
  description: string;
  action: string;
  actionIcon: LucideIcon;
};

const SCREENS: Record<Exclude<GameStatus, 'playing'>, Screen> = {
  ready: {
    icon: Play,
    iconClass: 'bg-primary/10 text-primary',
    title: 'Marbly',
    description: 'Roll die Murmel über die Rampe ins goldene Ziel. Fällst du runter, ist das Spiel vorbei.',
    action: 'Spiel starten',
    actionIcon: Play,
  },
  won: {
    icon: Trophy,
    iconClass: 'bg-success/15 text-success',
    title: 'Geschafft!',
    description: 'Du hast das Ziel erreicht.',
    action: 'Nochmal spielen',
    actionIcon: RotateCcw,
  },
  lost: {
    icon: RotateCcw,
    iconClass: 'bg-destructive/10 text-destructive',
    title: 'Game Over',
    description: 'Die Murmel ist von der Plattform gefallen.',
    action: 'Nochmal versuchen',
    actionIcon: RotateCcw,
  },
};

export function App() {
  useThemeColorMeta();
  const { theme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [status, setStatus] = useState<GameStatus>('ready');
  const [usingGyro, setUsingGyro] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const game = new Game(container, theme, setStatus);
    gameRef.current = game;
    return () => {
      game.dispose();
      gameRef.current = null;
    };
    // The game is created once; theme changes are applied by the effect below.
  }, []);

  useEffect(() => {
    gameRef.current?.setTheme(theme);
  }, [theme]);

  const start = async () => {
    const game = gameRef.current;
    if (!game) return;
    await game.start();
    // The first orientation event can arrive a moment after permission is granted.
    window.setTimeout(() => setUsingGyro(game.isUsingGyroscope()), 300);
  };

  const playing = status === 'playing';

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden pt-safe-top">
      <AppHeader
        center={playing && <ControlBadge usingGyro={usingGyro} />}
        end={
          playing && (
            <Button variant="outline" size="icon" onClick={start} aria-label="Neu starten">
              <RotateCcw />
            </Button>
          )
        }
      />
      <main className="relative min-h-0 flex-1">
        <div ref={containerRef} className="absolute inset-0" />
        {!playing && <Overlay screen={SCREENS[status]} showControls={status === 'ready'} onAction={start} />}
      </main>
    </div>
  );
}

// One opaque bar on every screen: title left, control hint centred, actions and theme toggle right.
function AppHeader({ center, end }: { center: ReactNode; end: ReactNode }) {
  return (
    <header className="grid h-11 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 bg-background px-4">
      <span className="truncate text-lg font-semibold">Marbly</span>
      <div className="flex items-center">{center}</div>
      <div className="flex items-center justify-end gap-2">
        {end}
        <ThemeToggle />
      </div>
    </header>
  );
}

function ControlBadge({ usingGyro }: { usingGyro: boolean }) {
  const Icon = usingGyro ? Smartphone : Keyboard;
  return (
    <span className="flex h-9 items-center gap-1 text-xs font-semibold text-muted-foreground">
      <Icon className="size-4" aria-hidden="true" />
      {usingGyro ? 'Neigen' : 'WASD'}
    </span>
  );
}

function Overlay({ screen, showControls, onAction }: { screen: Screen; showControls: boolean; onAction: () => void }) {
  const { icon: Icon, actionIcon: ActionIcon } = screen;
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/40 p-4 pb-safe-bottom backdrop-blur-sm">
      <Card className="w-full max-w-sm animate-pop">
        <CardHeader className="justify-items-center text-center">
          <div className={cn('mb-2 flex size-14 items-center justify-center rounded-full', screen.iconClass)}>
            <Icon className="size-7" aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl font-semibold">{screen.title}</CardTitle>
          <CardDescription>{screen.description}</CardDescription>
        </CardHeader>
        {showControls && (
          <CardContent>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <ControlHint icon={Smartphone} title="iPhone" text="Gerät neigen" />
              <ControlHint icon={Keyboard} title="Desktop" text="WASD / Pfeiltasten" />
            </div>
          </CardContent>
        )}
        <CardFooter>
          <Button size="lg" className="w-full" onClick={onAction} autoFocus>
            <ActionIcon data-icon="inline-start" />
            {screen.action}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

function ControlHint({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-lg bg-muted p-3 text-center">
      <Icon className="size-5 text-muted-foreground" aria-hidden="true" />
      <span className="font-semibold">{title}</span>
      <span className="text-muted-foreground">{text}</span>
    </div>
  );
}

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const options = [
    { value: 'light', icon: Sun, label: 'Hell' },
    { value: 'dark', icon: Moon, label: 'Dunkel' },
  ] as const;
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      spacing={0}
      value={theme}
      onValueChange={(value) => {
        if (value === 'light' || value === 'dark') setTheme(value);
      }}
      aria-label="Darstellung"
    >
      {options.map(({ value, icon: OptionIcon, label }) => (
        <ToggleGroupItem key={value} value={value} aria-label={label} className="size-9">
          <OptionIcon className="size-4" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
