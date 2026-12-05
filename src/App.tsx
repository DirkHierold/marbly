import { useEffect, useRef, useState } from 'react';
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
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [status, setStatus] = useState<GameStatus>('ready');
  const [usingGyro, setUsingGyro] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const game = new Game(container, setStatus);
    gameRef.current = game;
    return () => {
      game.dispose();
      gameRef.current = null;
    };
  }, []);

  const start = async () => {
    const game = gameRef.current;
    if (!game) return;
    await game.start();
    // The first orientation event can arrive a moment after permission is granted.
    window.setTimeout(() => setUsingGyro(game.isUsingGyroscope()), 300);
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <div ref={containerRef} className="absolute inset-0" />

      {status === 'playing' ? (
        <Hud usingGyro={usingGyro} onRestart={start} />
      ) : (
        <Overlay screen={SCREENS[status]} showControls={status === 'ready'} onAction={start} />
      )}
    </div>
  );
}

function Hud({ usingGyro, onRestart }: { usingGyro: boolean; onRestart: () => void }) {
  const Icon = usingGyro ? Smartphone : Keyboard;
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-4 pt-safe-top">
      <span className="flex h-9 items-center gap-1.5 rounded-md bg-background/80 px-3 text-xs font-semibold text-muted-foreground shadow-xs ring-1 ring-foreground/10 backdrop-blur">
        <Icon className="size-4" aria-hidden="true" />
        {usingGyro ? 'Gerät neigen' : 'WASD / Pfeiltasten'}
      </span>
      <Button
        variant="outline"
        size="icon"
        className="pointer-events-auto bg-background/80 backdrop-blur"
        onClick={onRestart}
        aria-label="Neu starten"
      >
        <RotateCcw />
      </Button>
    </header>
  );
}

function Overlay({ screen, showControls, onAction }: { screen: Screen; showControls: boolean; onAction: () => void }) {
  const { icon: Icon, actionIcon: ActionIcon } = screen;
  return (
    <div className="absolute inset-0 flex flex-col bg-background/40 backdrop-blur-sm">
      <header className="flex items-center justify-end px-4 pt-safe-top">
        <ThemeToggle />
      </header>
      <div className="flex flex-1 items-center justify-center p-4 pb-safe-bottom">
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
      className="bg-background"
    >
      {options.map(({ value, icon: OptionIcon, label }) => (
        <ToggleGroupItem key={value} value={value} aria-label={label} className="size-9">
          <OptionIcon className="size-4" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
