import { Head, router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { createPortalStar, PORTAL_THEME_KEYS as THEME_KEYS, PORTAL_THEMES as THEMES } from '@/lib/portal-engine';
import type { PortalStar as Star, RealmThemeKey } from '@/lib/portal-engine';
import './portal.css';

type PortalPhase = 'IDLE' | 'ENTERING' | 'TUNNEL' | 'ARRIVING';

type Ring = {
    z: number;
    rotation: number;
    sides: number;
    spinSpeed: number;
    pulseOffset: number;
};

type Nebula = {
    x: number;
    y: number;
    radius: number;
    phase: number;
};

type LightningArc = {
    points: Array<{ x: number; y: number }>;
    life: number;
    decay: number;
    width: number;
};

const NUM_STARS = 280;
const NUM_RINGS = 28;
const NUM_NEBULAE = 5;

type PortalProps = {
    autoEnter?: boolean;
    redirectTo?: string;
};

export default function Portal({ autoEnter = false, redirectTo }: PortalProps = {}) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const flashRef = useRef<HTMLDivElement | null>(null);
    const exitingStartedRef = useRef(false);
    const redirectedRef = useRef(false);

    const [themeKey, setThemeKey] = useState<RealmThemeKey>(redirectTo ? 'gold' : 'cyan');
    const [phase, setPhase] = useState<PortalPhase>(autoEnter ? 'ENTERING' : 'IDLE');
    const [exiting, setExiting] = useState(false);
    const [autoLoop, setAutoLoop] = useState(false);
    const [stayInside, setStayInside] = useState(false);
    const [speedMultiplier, setSpeedMultiplier] = useState(redirectTo ? 1.4 : 1.0);
    const [audioEnabled, setAudioEnabled] = useState(false);
    const [hudCollapsed, setHudCollapsed] = useState(false);

    const simRef = useRef({
        themeKey: (redirectTo ? 'gold' : 'cyan') as RealmThemeKey,
        phase: (autoEnter ? 'ENTERING' : 'IDLE') as PortalPhase,
        phaseTimer: 0,
        autoLoop: false,
        stayInside: false,
        speedMultiplier: redirectTo ? 1.4 : 1.0,
        tunnelIntensity: 0,
        speedFactor: 0.35,
        shakeIntensity: 0,
        flashAlpha: 0,
        time: 0,
        lastTime: 0,
        width: 0,
        height: 0,
        targetParallaxX: 0,
        targetParallaxY: 0,
        parallaxX: 0,
        parallaxY: 0,
        stars: [] as Star[],
        rings: [] as Ring[],
        nebulae: [] as Nebula[],
        arcs: [] as LightningArc[],
    });

    const audioRef = useRef<{
        ctx: AudioContext | null;
        enabled: boolean;
        droneOsc1: OscillatorNode | null;
        droneOsc2: OscillatorNode | null;
        droneFilter: BiquadFilterNode | null;
        droneGain: GainNode | null;
    }>({
        ctx: null,
        enabled: false,
        droneOsc1: null,
        droneOsc2: null,
        droneFilter: null,
        droneGain: null,
    });

    useEffect(() => {
        simRef.current.themeKey = themeKey;
    }, [themeKey]);

    useEffect(() => {
        simRef.current.autoLoop = autoLoop;
    }, [autoLoop]);

    useEffect(() => {
        simRef.current.stayInside = stayInside;
    }, [stayInside]);

    useEffect(() => {
        simRef.current.speedMultiplier = speedMultiplier;
    }, [speedMultiplier]);

    const playWarpBurst = useCallback(() => {
        const audio = audioRef.current;

        if (!audio.enabled || !audio.ctx) {
            return;
        }

        try {
            const ctx = audio.ctx;
            const now = ctx.currentTime;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(90, now);
            osc.frequency.exponentialRampToValueAtTime(520, now + 0.65);
            osc.frequency.exponentialRampToValueAtTime(65, now + 1.5);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(0.18, now + 0.45);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 1.65);

            const bufferSize = Math.floor(ctx.sampleRate * 1.4);
            const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
            const data = buffer.getChannelData(0);

            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(250, now);
            filter.frequency.exponentialRampToValueAtTime(2200, now + 0.6);
            filter.frequency.exponentialRampToValueAtTime(180, now + 1.4);
            filter.Q.value = 1.6;

            const nGain = ctx.createGain();
            nGain.gain.setValueAtTime(0.001, now);
            nGain.gain.linearRampToValueAtTime(0.14, now + 0.5);
            nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

            noise.connect(filter);
            filter.connect(nGain);
            nGain.connect(ctx.destination);
            noise.start(now);
        } catch {
            // Ignore audio errors
        }
    }, []);

    const triggerTeleport = useCallback(() => {
        const sim = simRef.current;

        if (sim.phase === 'TUNNEL' && sim.stayInside) {
            sim.stayInside = false;
            setStayInside(false);
            sim.phase = 'ARRIVING';
            sim.phaseTimer = 0;
            sim.flashAlpha = 0.85;
            setPhase('ARRIVING');
            playWarpBurst();

            return;
        }

        if (sim.phase === 'IDLE' || sim.phase === 'ARRIVING') {
            sim.phase = 'ENTERING';
            sim.phaseTimer = 0;
            setPhase('ENTERING');
            playWarpBurst();
        }
    }, [playWarpBurst]);

    const toggleAudio = useCallback(() => {
        try {
            const audio = audioRef.current;

            if (!audio.ctx) {
                const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

                if (!AudioCtx) {
                    return;
                }

                const ctx = new AudioCtx();
                const droneFilter = ctx.createBiquadFilter();
                droneFilter.type = 'lowpass';
                droneFilter.frequency.value = 180;
                droneFilter.Q.value = 4;

                const droneGain = ctx.createGain();
                droneGain.gain.value = 0;

                const droneOsc1 = ctx.createOscillator();
                droneOsc1.type = 'sawtooth';
                droneOsc1.frequency.value = 55;

                const droneOsc2 = ctx.createOscillator();
                droneOsc2.type = 'triangle';
                droneOsc2.frequency.value = 110.5;

                droneOsc1.connect(droneFilter);
                droneOsc2.connect(droneFilter);
                droneFilter.connect(droneGain);
                droneGain.connect(ctx.destination);

                droneOsc1.start();
                droneOsc2.start();

                audio.ctx = ctx;
                audio.droneFilter = droneFilter;
                audio.droneGain = droneGain;
                audio.droneOsc1 = droneOsc1;
                audio.droneOsc2 = droneOsc2;
            }

            if (audio.ctx.state === 'suspended') {
                void audio.ctx.resume();
            }

            audio.enabled = !audio.enabled;
            setAudioEnabled(audio.enabled);

            if (audio.droneGain) {
                audio.droneGain.gain.setTargetAtTime(audio.enabled ? 0.08 : 0, audio.ctx.currentTime, 0.25);
            }
        } catch {
            // Ignore audio init errors
        }
    }, []);

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas) {
            return;
        }

        const ctx = canvas.getContext('2d');

        if (!ctx) {
            return;
        }

        const sim = simRef.current;

        function resize() {
            if (!canvas || !ctx) {
                return;
            }

            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            sim.width = window.innerWidth;
            sim.height = window.innerHeight;
            canvas.width = Math.floor(sim.width * dpr);
            canvas.height = Math.floor(sim.height * dpr);
            canvas.style.width = `${sim.width}px`;
            canvas.style.height = `${sim.height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        function initSceneObjects() {
            sim.stars = Array.from({ length: NUM_STARS }, () => createPortalStar(Math.random() * 1400 + 20));
            sim.rings = Array.from({ length: NUM_RINGS }, (_, i) => ({
                z: (i / NUM_RINGS) * 1400,
                rotation: (i / NUM_RINGS) * Math.PI * 2,
                sides: i % 3 === 0 ? 6 : i % 2 === 0 ? 12 : 0,
                spinSpeed: (i % 2 === 0 ? 1 : -1) * (0.25 + Math.random() * 0.4),
                pulseOffset: Math.random() * Math.PI * 2,
            }));
            sim.nebulae = Array.from({ length: NUM_NEBULAE }, () => ({
                x: (Math.random() - 0.5) * 1.4,
                y: (Math.random() - 0.5) * 1.4,
                radius: 0.35 + Math.random() * 0.45,
                phase: Math.random() * Math.PI * 2,
            }));
        }

        function spawnLightningArc(cx: number, cy: number, baseRadius: number) {
            const angleStart = Math.random() * Math.PI * 2;
            const segments = 7;
            const points: Array<{ x: number; y: number }> = [];

            for (let i = 0; i <= segments; i++) {
                const t = i / segments;
                const r = baseRadius * (0.85 + t * 1.65);
                const a = angleStart + (Math.random() - 0.5) * 0.32;
                points.push({
                    x: cx + Math.cos(a) * r,
                    y: cy + Math.sin(a) * r,
                });
            }

            sim.arcs.push({
                points,
                life: 1.0,
                decay: 2.8 + Math.random() * 2.4,
                width: 1.2 + Math.random() * 2.2,
            });
        }

        function updateSimulation(dt: number) {
            sim.time += dt;
            sim.phaseTimer += dt;

            sim.parallaxX += (sim.targetParallaxX - sim.parallaxX) * Math.min(1, dt * 6.5);
            sim.parallaxY += (sim.targetParallaxY - sim.parallaxY) * Math.min(1, dt * 6.5);

            let targetTunnel = 0;
            let targetSpeed = 0.45 * sim.speedMultiplier;
            let targetShake = 0;

            if (sim.phase === 'IDLE') {
                targetTunnel = 0.0;
                targetSpeed = 0.45 * sim.speedMultiplier;
                targetShake = 0;

                if (sim.autoLoop && sim.phaseTimer > 2.2) {
                    triggerTeleport();
                }
            } else if (sim.phase === 'ENTERING') {
                const progress = Math.min(1, sim.phaseTimer / 1.05);
                targetTunnel = Math.pow(progress, 1.8);
                targetSpeed = (0.45 + progress * 4.8) * sim.speedMultiplier;
                targetShake = progress * 14;

                if (progress > 0.72) {
                    sim.flashAlpha = Math.max(sim.flashAlpha, (progress - 0.72) / 0.28);
                }

                if (progress >= 1) {
                    sim.phase = 'TUNNEL';
                    sim.phaseTimer = 0;
                    sim.flashAlpha = 1.0;
                    setPhase('TUNNEL');
                }
            } else if (sim.phase === 'TUNNEL') {
                targetTunnel = 1.0;
                targetSpeed = 4.2 * sim.speedMultiplier;
                targetShake = 3.2 * Math.min(1.5, sim.speedMultiplier);

                if (!sim.stayInside && sim.phaseTimer > (redirectTo ? 1.8 : 3.6)) {
                    const nextIdx = (THEME_KEYS.indexOf(sim.themeKey) + 1) % THEME_KEYS.length;
                    const nextKey = THEME_KEYS[nextIdx];
                    sim.themeKey = nextKey;
                    setThemeKey(nextKey);
                    sim.phase = 'ARRIVING';
                    sim.phaseTimer = 0;
                    sim.flashAlpha = 0.92;
                    setPhase('ARRIVING');
                    playWarpBurst();
                }
            } else if (sim.phase === 'ARRIVING') {
                const progress = Math.min(1, sim.phaseTimer / 1.7);
                const easeOut = 1 - Math.pow(1 - progress, 3);
                targetTunnel = 1.0 - easeOut;
                targetSpeed = (4.2 * (1 - easeOut) + 0.45 * easeOut) * sim.speedMultiplier;
                targetShake = (1 - easeOut) * 6;

                if (redirectTo && progress > 0.55 && !exitingStartedRef.current) {
                    exitingStartedRef.current = true;
                    setExiting(true);
                }

                if (redirectTo && progress > 0.88 && !redirectedRef.current) {
                    redirectedRef.current = true;
                    router.visit(redirectTo);
                }

                if (progress >= 1) {
                    sim.phase = 'IDLE';
                    sim.phaseTimer = 0;
                    setPhase('IDLE');
                }
            }

            sim.tunnelIntensity += (targetTunnel - sim.tunnelIntensity) * Math.min(1, dt * 5.2);
            sim.speedFactor += (targetSpeed - sim.speedFactor) * Math.min(1, dt * 4.5);
            sim.shakeIntensity += (targetShake - sim.shakeIntensity) * Math.min(1, dt * 8.0);
            sim.flashAlpha = Math.max(0, sim.flashAlpha - dt * 1.9);

            if (flashRef.current) {
                flashRef.current.style.opacity = sim.flashAlpha.toFixed(3);
            }

            const zAdvance = sim.speedFactor * dt * 280;

            for (const s of sim.stars) {
                s.prevZ = s.z;
                s.z -= zAdvance;

                if (s.z <= 8) {
                    const ns = createPortalStar(1400);
                    s.angle = ns.angle;
                    s.radius = ns.radius;
                    s.z = ns.z;
                    s.prevZ = ns.z;
                    s.size = ns.size;
                }
            }

            for (const r of sim.rings) {
                r.z -= zAdvance * 0.92;
                r.rotation += r.spinSpeed * dt * (0.6 + sim.speedFactor * 0.55);

                if (r.z <= 12) {
                    r.z += 1400;
                }
            }

            for (let i = sim.arcs.length - 1; i >= 0; i--) {
                sim.arcs[i].life -= sim.arcs[i].decay * dt;

                if (sim.arcs[i].life <= 0) {
                    sim.arcs.splice(i, 1);
                }
            }

            const audio = audioRef.current;

            if (audio.enabled && audio.ctx && audio.droneFilter && audio.droneOsc1) {
                const now = audio.ctx.currentTime;
                audio.droneFilter.frequency.setTargetAtTime(160 + sim.speedFactor * 95 + sim.tunnelIntensity * 260, now, 0.12);
                audio.droneOsc1.frequency.setTargetAtTime(55 + sim.speedFactor * 8, now, 0.15);
            }
        }

        function render() {
            if (!ctx) {
                return;
            }

            const theme = THEMES[sim.themeKey];
            const { width, height, tunnelIntensity, speedFactor, shakeIntensity, time } = sim;
            const maxDim = Math.max(width, height);
            const minDim = Math.min(width, height);

            const shakeX = (Math.random() - 0.5) * shakeIntensity;
            const shakeY = (Math.random() - 0.5) * shakeIntensity;

            const cx = width * 0.5 + sim.parallaxX * width * 0.12 + shakeX;
            const cy = height * 0.5 + sim.parallaxY * height * 0.12 + shakeY;

            const bgGrad = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, maxDim * 0.8);
            bgGrad.addColorStop(0, theme.bgInner);
            bgGrad.addColorStop(0.55, '#050711');
            bgGrad.addColorStop(1, theme.bgOuter);
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, width, height);

            if (tunnelIntensity < 0.95) {
                ctx.save();
                ctx.globalCompositeOperation = 'screen';
                const nebAlpha = 1 - tunnelIntensity * 0.65;

                for (let i = 0; i < sim.nebulae.length; i++) {
                    const n = sim.nebulae[i];
                    const nx = width * 0.5 + (n.x + Math.sin(time * 0.25 + n.phase) * 0.08) * width * 0.5;
                    const ny = height * 0.5 + (n.y + Math.cos(time * 0.2 + n.phase) * 0.08) * height * 0.5;
                    const nr = n.radius * minDim;
                    const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
                    ng.addColorStop(0, i % 2 === 0 ? theme.nebula1 : theme.nebula2);
                    ng.addColorStop(1, 'transparent');
                    ctx.globalAlpha = nebAlpha;
                    ctx.fillStyle = ng;
                    ctx.beginPath();
                    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
                    ctx.fill();
                }

                ctx.restore();
            }

            const fov = minDim * (0.48 + tunnelIntensity * 0.18);
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            for (const s of sim.stars) {
                const scale = fov / s.z;
                const prevScale = fov / Math.max(s.prevZ, 1);

                const radMultiplier = (1 - tunnelIntensity) * 0.65 + tunnelIntensity * 1.1;
                const dist = s.radius * minDim * 0.55 * radMultiplier;
                const swirl = time * 0.35 + (1 - s.z / 1400) * (1.2 + tunnelIntensity * 0.8);

                const x = cx + Math.cos(s.angle + swirl) * dist * scale;
                const y = cy + Math.sin(s.angle + swirl) * dist * scale;

                const streakFactor = 1 + speedFactor * (0.65 + tunnelIntensity * 1.15);
                const px = cx + Math.cos(s.angle + swirl - 0.015) * dist * ((prevScale / streakFactor) * 0.92 + scale * 0.08);
                const py = cy + Math.sin(s.angle + swirl - 0.015) * dist * ((prevScale / streakFactor) * 0.92 + scale * 0.08);

                if (x < -100 || x > width + 100 || y < -100 || y > height + 100) {
                    continue;
                }

                const depthAlpha = Math.min(1, (1 - s.z / 1400) * 1.35) * s.brightness;
                ctx.strokeStyle = s.z < 420 ? theme.accent : theme.primary;
                ctx.globalAlpha = depthAlpha;
                ctx.lineWidth = Math.max(0.7, s.size * scale * 0.48);
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(x, y);
                ctx.stroke();
            }

            ctx.restore();

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const sortedRings = sim.rings.slice().sort((a, b) => b.z - a.z);

            for (let i = 0; i < sortedRings.length; i++) {
                const r = sortedRings[i];
                const t = 1 - r.z / 1400;

                if (t < 0 || t > 1) {
                    continue;
                }

                const ringScale = fov / r.z;
                const baseRad = minDim * (0.18 + tunnelIntensity * 0.24) * ringScale;

                if (baseRad > maxDim * 1.6) {
                    continue;
                }

                const alpha = Math.pow(t, 1.45) * (0.28 + tunnelIntensity * 0.58);
                const pulse = 1 + Math.sin(time * 4 + r.pulseOffset) * 0.03;

                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(r.rotation);
                ctx.strokeStyle = i % 2 === 0 ? theme.primary : theme.secondary;
                ctx.globalAlpha = Math.min(0.9, alpha);
                ctx.lineWidth = Math.max(1.0, (1.5 + t * 5.2) * (0.65 + tunnelIntensity * 0.5));

                if (r.sides === 0) {
                    ctx.beginPath();
                    ctx.arc(0, 0, baseRad * pulse, 0, Math.PI * 2);
                    ctx.stroke();
                } else {
                    ctx.beginPath();

                    for (let s = 0; s <= r.sides; s++) {
                        const ang = (s / r.sides) * Math.PI * 2;
                        const px = Math.cos(ang) * baseRad * pulse;
                        const py = Math.sin(ang) * baseRad * pulse;

                        if (s === 0) {
                            ctx.moveTo(px, py);
                        } else {
                            ctx.lineTo(px, py);
                        }
                    }

                    ctx.stroke();
                }

                ctx.restore();
            }

            ctx.restore();

            const portalVisibility = Math.max(0, 1 - tunnelIntensity * 0.92);
            const portalRadius = minDim * (0.22 + tunnelIntensity * 0.65) * (1 + Math.sin(time * 2.4) * 0.025);

            if (portalVisibility > 0.02) {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.globalAlpha = portalVisibility;

                const halo = ctx.createRadialGradient(cx, cy, portalRadius * 0.4, cx, cy, portalRadius * 1.9);
                halo.addColorStop(0, theme.accent);
                halo.addColorStop(0.28, `rgba(${theme.primaryRgb}, 0.65)`);
                halo.addColorStop(0.55, 'rgba(0,0,0,0)');
                ctx.fillStyle = halo;
                ctx.beginPath();
                ctx.arc(cx, cy, portalRadius * 1.9, 0, Math.PI * 2);
                ctx.fill();

                for (let layer = 0; layer < 4; layer++) {
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(time * (layer % 2 === 0 ? 1.4 : -1.8) * (0.8 + layer * 0.25));
                    ctx.strokeStyle = layer === 0 ? theme.accent : layer % 2 === 0 ? theme.primary : theme.secondary;
                    ctx.lineWidth = (layer === 0 ? 5 : 3.2) * (1 + speedFactor * 0.12);
                    ctx.lineCap = 'round';
                    ctx.setLineDash([portalRadius * 0.85, portalRadius * 0.35, portalRadius * 0.45, portalRadius * 0.25]);
                    ctx.beginPath();
                    ctx.arc(0, 0, portalRadius * (0.94 + layer * 0.06), 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }

                ctx.globalCompositeOperation = 'source-over';
                const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, portalRadius * 0.88);
                coreGrad.addColorStop(0, '#010105');
                coreGrad.addColorStop(0.68, theme.bgInner);
                coreGrad.addColorStop(1, `rgba(${theme.primaryRgb}, 0.22)`);
                ctx.fillStyle = coreGrad;
                ctx.beginPath();
                ctx.arc(cx, cy, portalRadius * 0.88, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
            }

            if (tunnelIntensity > 0.05) {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                const coreR = minDim * (0.14 + speedFactor * 0.025);
                const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR * 2.2);
                coreGlow.addColorStop(0, `rgba(255, 255, 255, ${0.85 * tunnelIntensity})`);
                coreGlow.addColorStop(0.3, `rgba(${theme.primaryRgb}, ${0.55 * tunnelIntensity})`);
                coreGlow.addColorStop(1, 'transparent');
                ctx.fillStyle = coreGlow;
                ctx.beginPath();
                ctx.arc(cx, cy, coreR * 2.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            if (Math.random() < 0.18 + speedFactor * 0.14) {
                const arcBase = portalVisibility > 0.2 ? portalRadius : minDim * 0.18;
                spawnLightningArc(cx, cy, arcBase);
            }

            if (sim.arcs.length > 0) {
                ctx.save();
                ctx.globalCompositeOperation = 'lighter';
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';

                for (const arc of sim.arcs) {
                    ctx.globalAlpha = Math.max(0, arc.life);
                    ctx.strokeStyle = theme.accent;
                    ctx.lineWidth = arc.width;
                    ctx.shadowColor = theme.primary;
                    ctx.shadowBlur = 12;
                    ctx.beginPath();
                    ctx.moveTo(arc.points[0].x, arc.points[0].y);

                    for (let p = 1; p < arc.points.length; p++) {
                        ctx.lineTo(arc.points[p].x, arc.points[p].y);
                    }

                    ctx.stroke();
                }

                ctx.restore();
            }
        }

        resize();
        initSceneObjects();

        let rafId = 0;
        const animate = (now: number) => {
            if (!sim.lastTime) {
                sim.lastTime = now;
            }

            const dt = Math.min(0.05, (now - sim.lastTime) / 1000);
            sim.lastTime = now;

            updateSimulation(dt);
            render();

            rafId = window.requestAnimationFrame(animate);
        };
        rafId = window.requestAnimationFrame(animate);

        const updateParallax = (clientX: number, clientY: number) => {
            sim.targetParallaxX = clientX / Math.max(1, sim.width) - 0.5;
            sim.targetParallaxY = clientY / Math.max(1, sim.height) - 0.5;
        };

        const onMouseMove = (event: MouseEvent) => updateParallax(event.clientX, event.clientY);
        const onTouchMove = (event: TouchEvent) => {
            if (event.touches.length > 0) {
                updateParallax(event.touches[0].clientX, event.touches[0].clientY);
            }
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.code === 'Space' || event.code === 'Enter') {
                event.preventDefault();
                triggerTeleport();
            } else if (event.key === 'h' || event.key === 'H') {
                setHudCollapsed((prev) => !prev);
            }
        };

        window.addEventListener('resize', resize);
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('touchmove', onTouchMove, { passive: true });
        window.addEventListener('keydown', onKeyDown);

        const audio = audioRef.current;

        return () => {
            window.cancelAnimationFrame(rafId);
            window.removeEventListener('resize', resize);
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('keydown', onKeyDown);

            if (audio.ctx) {
                void audio.ctx.close();
                audio.ctx = null;
                audio.enabled = false;
            }
        };
    }, [playWarpBurst, redirectTo, triggerTeleport]);

    const currentTheme = THEMES[themeKey];
    const rootStyle = {
        '--portal-primary': currentTheme.primary,
        '--portal-primary-rgb': currentTheme.primaryRgb,
        '--portal-secondary': currentTheme.secondary,
        '--portal-accent-glow': currentTheme.accent,
    } as CSSProperties;

    const phaseLabel =
        phase === 'IDLE'
            ? 'Portal Open • Ready'
            : phase === 'ENTERING'
              ? 'Entering Event Horizon...'
              : phase === 'TUNNEL'
                ? stayInside
                    ? 'Hyperspace Drift'
                    : 'Inside Warp Tunnel'
                : 'Arriving • New Realm';

    const enterButtonLabel = phase === 'IDLE' ? 'Enter Portal' : phase === 'ENTERING' ? 'Warping...' : phase === 'TUNNEL' ? (stayInside ? 'Exit Portal' : 'In Transit...') : 'Teleport Again';

    return (
        <>
            <Head title="Dimensional Portal & Teleport Tunnel" />

            <div className={`portal-root${exiting ? ' exiting' : ''}`} style={rootStyle}>
                <canvas ref={canvasRef} className="portal-canvas" aria-label="Interactive Portal and Teleport Tunnel" onClick={triggerTeleport} />

                <div className="portal-vignette" />
                <div ref={flashRef} className="portal-flash" />

                <div className="portal-phase-badge">
                    <span className="portal-status-dot" />
                    <span>{phaseLabel}</span>
                </div>

                <div className="portal-top-right-controls">
                    <button type="button" className="portal-icon-btn" title="Toggle Web Audio Sound Effects" aria-label="Toggle Sound" onClick={toggleAudio}>
                        {audioEnabled ? (
                            <svg viewBox="0 0 24 24">
                                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24">
                                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                                <line x1="23" y1="9" x2="17" y2="15" />
                                <line x1="17" y1="9" x2="23" y2="15" />
                            </svg>
                        )}
                    </button>

                    <button type="button" className="portal-icon-btn" title="Hide / Show Controls" aria-label="Toggle Controls" onClick={() => setHudCollapsed((prev) => !prev)}>
                        <svg viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </svg>
                    </button>
                </div>

                {!redirectTo && (
                    <div className={`portal-hud-panel${hudCollapsed ? ' collapsed' : ''}`}>
                        <div className="portal-hud-row-primary">
                            <button type="button" className="portal-enter-btn" onClick={triggerTeleport}>
                                {enterButtonLabel}
                            </button>

                            <div className="portal-mode-toggles">
                                <button
                                    type="button"
                                    className={`portal-toggle-pill${autoLoop ? ' active' : ''}`}
                                    title="Continuously cycle teleport jumps"
                                    onClick={() => {
                                        setAutoLoop((prev) => {
                                            const next = !prev;

                                            if (next && simRef.current.phase === 'IDLE') {
                                                triggerTeleport();
                                            }

                                            return next;
                                        });
                                    }}
                                >
                                    <span>Auto-Loop</span>
                                </button>
                                <button
                                    type="button"
                                    className={`portal-toggle-pill${stayInside ? ' active' : ''}`}
                                    title="Remain flying inside the hyperspace tunnel"
                                    onClick={() => {
                                        setStayInside((prev) => {
                                            const next = !prev;

                                            if (next && simRef.current.phase === 'IDLE') {
                                                triggerTeleport();
                                            }

                                            return next;
                                        });
                                    }}
                                >
                                    <span>Stay Inside</span>
                                </button>
                            </div>
                        </div>

                        <div className="portal-hud-row-secondary">
                            <div className="portal-theme-selector">
                                <span className="portal-theme-label">Realm</span>
                                {THEME_KEYS.map((key) => {
                                    const item = THEMES[key];

                                    return (
                                        <button
                                            key={key}
                                            type="button"
                                            className={`portal-theme-dot${themeKey === key ? ' active' : ''}`}
                                            title={item.name}
                                            aria-label={item.name}
                                            style={{
                                                background: `radial-gradient(circle at 30% 30%, ${item.accent}, ${item.primary}, ${item.secondary})`,
                                                color: item.primary,
                                            }}
                                            onClick={() => setThemeKey(key)}
                                        />
                                    );
                                })}
                            </div>

                            <div className="portal-speed-control">
                                <span className="portal-theme-label">Speed</span>
                                <input type="range" min={0.4} max={2.5} step={0.1} value={speedMultiplier} onChange={(event) => setSpeedMultiplier(Number.parseFloat(event.target.value))} />
                                <span className="portal-speed-value">{speedMultiplier.toFixed(1)}×</span>
                            </div>
                        </div>

                        <div className="portal-hint-text">
                            Press <strong>Enter</strong> / <strong>Space</strong> or click the portal to teleport • Move cursor or drag to shift perspective
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
