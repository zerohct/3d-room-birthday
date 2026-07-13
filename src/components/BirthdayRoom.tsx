import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, ContactShadows, Html, Float, Sparkles, Text } from "@react-three/drei";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";

// Easily customize the Polaroid photo images next to the boy by changing these URLs!
const POLAROID_IMAGES = [
  "/img/sinh ra.png",
  "/img/thiếu niên.png",
  "/img/thanh niên.png",
  "/img/tốt nghiệp.png",
  "/img/hiện tại.png",
];

// Labels for each polaroid memory card
const POLAROID_LABELS = [
  "Dấu Chân Đầu Đời",
  "Mùa Hoa Niên",
  "Thanh Xuân Rực Rỡ",
  "Trái Ngọt Trưởng Thành",
  "Sinh Nhật",
];

// Edit these messages to customize what greeting card appears when clicking each gift box!
const GIFT_WISHES = [
  "Chúc bạn đủ mạnh mẽ để vượt qua những khó khăn, đủ bản lĩnh để theo đuổi điều mình mong muốn và đủ hạnh phúc để tận hưởng những gì mình đang có. 🌸",
  "Chúc Bạn luôn tự tin vào giá trị của bản thân, kiên định với mục tiêu và thành công trên con đường bạn đã chọn.",
  "Chúc bạn mỗi ngày thức dậy đều có một lý do để mỉm cười và kết thúc ngày bằng niềm vui và sự bình yên.",
  "Chúc bạn như ánh mặt trời sau cơn mưa, luôn rực rỡ, ấm áp và mang đến những điều tốt đẹp cho mọi người xung quanh.",
  "Chúc em đi qua tháng năm vẫn giữ được sự dịu dàng trong tâm hồn, sự mạnh mẽ trong ý chí và sự hồn nhiên trong nụ cười.", // Boy's special gift
  "Chúc bạn mỗi ngày mới đều tràn ngập niềm vui, tiếng cười và những bất ngờ thú vị như hộp quà bí ẩn này vậy! ", // Secret wardrobe gift
];

// Edit these titles to customize the header of each gift card!
const GIFT_CARD_TITLES = [
  "Lời chúc",
  "Lời chúc",
  "Lời chúc",
  "Lời chúc",
  "Lời chúc",
  "Hộp quà bí mật",
];

class SoundEffects {
  private static ctx: AudioContext | null = null;

  private static init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  static playPop() {
    try {
      const ctx = this.init();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      osc.type = "sine";
      osc.frequency.setValueAtTime(450, now);
      osc.frequency.exponentialRampToValueAtTime(70, now + 0.08);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch (e) {
      console.warn("Failed to play pop sound:", e);
    }
  }

  static playChime() {
    try {
      const ctx = this.init();
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (major chord sweep)

      freqs.forEach((freq, idx) => {
        const time = now + idx * 0.07;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, time);

        gain.gain.setValueAtTime(0.0, time);
        gain.gain.linearRampToValueAtTime(0.1, time + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);

        osc.start(time);
        osc.stop(time + 0.4);
      });
    } catch (e) {
      console.warn("Failed to play chime sound:", e);
    }
  }

  static playGiftOpen() {
    try {
      const ctx = this.init();
      const now = ctx.currentTime;

      // Noise pop
      const bufferSize = ctx.sampleRate * 0.05;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const noiseGain = ctx.createGain();
      noise.connect(noiseGain);
      noiseGain.connect(ctx.destination);

      noiseGain.gain.setValueAtTime(0.12, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.005, now + 0.05);
      noise.start(now);

      // Chime sweep
      const freqs = [587.33, 880, 1174.66];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.04);
        gain.gain.setValueAtTime(0.08, now + idx * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22 + idx * 0.04);
        osc.start(now + idx * 0.04);
        osc.stop(now + 0.28);
      });
    } catch (e) {
      console.warn("Failed to play gift open sound:", e);
    }
  }

  static playBlow() {
    try {
      const ctx = this.init();
      const now = ctx.currentTime;

      const bufferSize = ctx.sampleRate * 0.3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(700, now);
      filter.frequency.exponentialRampToValueAtTime(150, now + 0.3);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.3);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + 0.31);
    } catch (e) {
      console.warn("Failed to play blow sound:", e);
    }
  }

  static playMatchStrike() {
    try {
      const ctx = this.init();
      const now = ctx.currentTime;

      const bufferSize = ctx.sampleRate * 0.08;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2800, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.08);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);

      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(1400, now);
      oscGain.gain.setValueAtTime(0.02, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } catch (e) {
      console.warn("Failed to play match strike sound:", e);
    }
  }

  static playSwitch() {
    try {
      const ctx = this.init();
      const now = ctx.currentTime;

      [0, 0.035].forEach((delay) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = "triangle";
        osc.frequency.setValueAtTime(150, now + delay);
        osc.frequency.exponentialRampToValueAtTime(1100, now + delay + 0.012);

        gain.gain.setValueAtTime(0.05, now + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.012);

        osc.start(now + delay);
        osc.stop(now + delay + 0.015);
      });
    } catch (e) {
      console.warn("Failed to play switch sound:", e);
    }
  }

  static playWardrobe() {
    try {
      const ctx = this.init();
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(80, now);
      osc.frequency.linearRampToValueAtTime(110, now + 0.2);
      osc.frequency.setValueAtTime(110, now + 0.2);
      osc.frequency.linearRampToValueAtTime(70, now + 0.4);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(130, now);
      filter.frequency.linearRampToValueAtTime(70, now + 0.4);

      gain.gain.setValueAtTime(0.0, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.06);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      osc.start(now);
      osc.stop(now + 0.42);
    } catch (e) {
      console.warn("Failed to play wardrobe sound:", e);
    }
  }
}

function Walls({ darkMode }: { darkMode: boolean }) {
  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color={darkMode ? "#735764" : "#f7d6e0"} />
      </mesh>
      {/* Back wall */}
      <mesh position={[0, 3, -5]} receiveShadow>
        <planeGeometry args={[10, 6]} />
        <meshStandardMaterial color={darkMode ? "#6e525f" : "#fde7f0"} />
      </mesh>
      {/* Side wall */}
      <mesh position={[-5, 3, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[10, 6]} />
        <meshStandardMaterial color={darkMode ? "#694d5b" : "#fcd6e6"} />
      </mesh>
      {/* Wall trim */}
      <mesh position={[0, 0.05, -4.95]}>
        <boxGeometry args={[10, 0.3, 0.05]} />
        <meshStandardMaterial color={darkMode ? "#d9ccd2" : "#ffffff"} />
      </mesh>
      {/* Window glass (opaque from the inside, backface culled from outside) */}
      <mesh position={[-4.95, 3.5, -1.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3, 2.2]} />
        <meshStandardMaterial
          color={darkMode ? "#171030" : "#bfe9ff"}
          emissive={darkMode ? "#0c081c" : "#bfe9ff"}
          emissiveIntensity={darkMode ? 0.05 : 0.3}
        />
      </mesh>
      {/* Window cross */}
      <mesh position={[-4.93, 3.5, -1.5]}>
        <boxGeometry args={[0.05, 2.2, 0.06]} />
        <meshStandardMaterial color={darkMode ? "#e3d3db" : "white"} />
      </mesh>
      <mesh position={[-4.93, 3.5, -1.5]}>
        <boxGeometry args={[0.05, 0.06, 3]} />
        <meshStandardMaterial color={darkMode ? "#e3d3db" : "white"} />
      </mesh>
    </group>
  );
}

function Bed() {
  return (
    <group position={[3, 0, -3]}>
      {/* Bed frame */}
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.6, 3.6]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* Mattress */}
      <mesh position={[0, 0.75, 0]} castShadow>
        <boxGeometry args={[2.3, 0.3, 3.5]} />
        <meshStandardMaterial color="#ffd1e0" />
      </mesh>
      {/* Headboard */}
      <mesh position={[0, 1.2, -1.7]} castShadow>
        <boxGeometry args={[2.4, 1.6, 0.2]} />
        <meshStandardMaterial color="#f5b8d0" />
      </mesh>
      {/* Pillow */}
      <mesh position={[-0.5, 1, -1.2]} castShadow>
        <boxGeometry args={[0.9, 0.2, 0.6]} />
        <meshStandardMaterial color="white" />
      </mesh>
      <mesh position={[0.5, 1, -1.2]} castShadow>
        <boxGeometry args={[0.9, 0.2, 0.6]} />
        <meshStandardMaterial color="white" />
      </mesh>
      {/* Plush bunny */}
      <group position={[0.6, 1.15, -0.4]}>
        <mesh castShadow>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#fff5fa" />
        </mesh>
        <mesh position={[-0.07, 0.2, 0]} castShadow>
          <capsuleGeometry args={[0.04, 0.2, 8, 8]} />
          <meshStandardMaterial color="#fff5fa" />
        </mesh>
        <mesh position={[0.07, 0.2, 0]} castShadow>
          <capsuleGeometry args={[0.04, 0.2, 8, 8]} />
          <meshStandardMaterial color="#fff5fa" />
        </mesh>
      </group>
    </group>
  );
}

function Rug() {
  return (
    <mesh position={[0, 0.01, 1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[2, 48]} />
      <meshStandardMaterial color="#f4a8c4" />
    </mesh>
  );
}

function Table() {
  return (
    <group position={[0, 0, 0.5]}>
      {/* Table top */}
      <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.1, 1.1, 0.1, 32]} />
        <meshStandardMaterial color="#fff" />
      </mesh>
      {/* Leg */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.2, 0.85, 16]} />
        <meshStandardMaterial color="#f5b8d0" />
      </mesh>
      <mesh position={[0, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.5, 0.04, 24]} />
        <meshStandardMaterial color="#f5b8d0" />
      </mesh>
    </group>
  );
}

function Candle({
  position,
  lit,
}: {
  position: [number, number, number];
  lit: boolean;
}) {
  const flameRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (flameRef.current && lit) {
      const t = state.clock.elapsedTime;
      flameRef.current.scale.y = 1 + Math.sin(t * 10) * 0.15;
      flameRef.current.scale.x = 1 + Math.cos(t * 8) * 0.08;
    }
  });
  return (
    <group position={position}>
      <mesh castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.18, 12]} />
        <meshStandardMaterial color="#fff" />
      </mesh>
      {lit && (
        <>
          <mesh ref={flameRef} position={[0, 0.16, 0]}>
            <coneGeometry args={[0.04, 0.14, 12]} />
            <meshStandardMaterial
              color="#ffb347"
              emissive="#ff8c00"
              emissiveIntensity={2}
              toneMapped={false}
            />
          </mesh>
          <pointLight position={[0, 0.18, 0]} intensity={0.6} distance={2} color="#ffa94d" />
        </>
      )}
    </group>
  );
}

function Cake({
  candlesLit,
  onToggleCandles,
}: {
  candlesLit: boolean;
  onToggleCandles: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  return (
    <group
      position={[0, 0.92, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onToggleCandles();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
      scale={hovered ? 1.05 : 1}
    >
      {/* Bottom tier */}
      <mesh castShadow position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.4, 48]} />
        <meshStandardMaterial color="#fff0f5" />
      </mesh>
      {/* Drip top */}
      <mesh castShadow position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.57, 0.55, 0.06, 48]} />
        <meshStandardMaterial color="#ff7eb6" />
      </mesh>
      {/* Middle tier */}
      <mesh castShadow position={[0, 0.62, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.3, 48]} />
        <meshStandardMaterial color="#ffd6e7" />
      </mesh>
      <mesh castShadow position={[0, 0.78, 0]}>
        <cylinderGeometry args={[0.4, 0.38, 0.05, 48]} />
        <meshStandardMaterial color="#ff5ca8" />
      </mesh>
      {/* Top tier */}
      <mesh castShadow position={[0, 0.92, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.22, 48]} />
        <meshStandardMaterial color="#fff0f5" />
      </mesh>
      {/* Strawberries */}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.5, 0.45, Math.sin(a) * 0.5]} castShadow>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial color="#ff3366" />
          </mesh>
        );
      })}
      {/* Candles */}
      <Candle position={[0, 1.03, 0]} lit={candlesLit} />
      <Candle position={[0.12, 1.03, 0.12]} lit={candlesLit} />
      <Candle position={[-0.12, 1.03, -0.12]} lit={candlesLit} />
    </group>
  );
}

function GiftBow({
  scale = 1,
  color,
  position = [0, 0, 0],
}: {
  scale?: number;
  color: string;
  position?: [number, number, number];
}) {
  return (
    <group scale={scale} position={position}>
      {/* Center Knot */}
      <mesh castShadow>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      {/* Left Loop */}
      <mesh position={[-0.07, 0.03, 0]} rotation={[0, 0, -0.45]} scale={[1.4, 0.8, 1]} castShadow>
        <torusGeometry args={[0.06, 0.018, 8, 16]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      {/* Right Loop */}
      <mesh position={[0.07, 0.03, 0]} rotation={[0, 0, 0.45]} scale={[1.4, 0.8, 1]} castShadow>
        <torusGeometry args={[0.06, 0.018, 8, 16]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      {/* Left Tail */}
      <mesh position={[-0.04, -0.07, 0.02]} rotation={[0.25, 0.1, 0.4]} castShadow>
        <boxGeometry args={[0.025, 0.12, 0.005]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      {/* Right Tail */}
      <mesh position={[0.04, -0.07, 0.02]} rotation={[0.25, -0.1, -0.4]} castShadow>
        <boxGeometry args={[0.025, 0.12, 0.005]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
    </group>
  );
}

function GiftBox({
  position,
  color,
  ribbon,
  index,
  onOpen,
}: {
  position: [number, number, number];
  color: string;
  ribbon: string;
  index: number;
  onOpen: (index: number) => void;
}) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  return (
    <Float speed={2} rotationIntensity={0.2} floatIntensity={0.3}>
      <group
        position={position}
        onClick={(e) => {
          e.stopPropagation();
          onOpen(index);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
        }}
        scale={hovered ? 1.1 : 1}
      >
        <mesh castShadow>
          <boxGeometry args={[0.6, 0.6, 0.6]} />
          <meshStandardMaterial color={color} roughness={0.3} metalness={0.1} />
        </mesh>
        {/* Ribbons */}
        <mesh>
          <boxGeometry args={[0.62, 0.1, 0.62]} />
          <meshStandardMaterial color={ribbon} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.1, 0.62, 0.62]} />
          <meshStandardMaterial color={ribbon} />
        </mesh>
        {/* Premium Bow */}
        <GiftBow position={[0, 0.32, 0]} color={ribbon} />
      </group>
    </Float>
  );
}

function Balloon({
  position,
  color,
  onPop,
}: {
  position: [number, number, number];
  color: string;
  onPop: (pos: [number, number, number]) => void;
}) {
  const [popped, setPopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const scaleRef = useRef(1);
  const groupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (hovered && !popped) {
      document.body.style.cursor = "pointer";
      return () => {
        document.body.style.cursor = "auto";
      };
    }
  }, [hovered, popped]);

  useEffect(() => {
    if (popped) {
      const timer = setTimeout(() => {
        setPopped(false);
        scaleRef.current = 0; // Reset scale to 0 to animate inflation
      }, 6000); // Respawn after 6 seconds
      return () => clearTimeout(timer);
    }
  }, [popped]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      const targetScale = popped ? 0 : (hovered ? 1.25 : 1);
      scaleRef.current = THREE.MathUtils.lerp(scaleRef.current, targetScale, 8 * delta);
      groupRef.current.scale.setScalar(scaleRef.current);
    }
  });

  return (
    <Float speed={popped ? 0 : 1.5} floatIntensity={popped ? 0 : 0.6}>
      <group
        ref={groupRef}
        position={position}
        onClick={(e) => {
          if (popped) return;
          e.stopPropagation();
          SoundEffects.playPop();
          setPopped(true);
          onPop(position);
        }}
        onPointerOver={(e) => {
          if (popped) return;
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={(e) => {
          if (popped) return;
          e.stopPropagation();
          setHovered(false);
        }}
      >
        <mesh castShadow>
          <sphereGeometry args={[0.3, 24, 24]} />
          <meshStandardMaterial color={color} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.32, 0]}>
          <coneGeometry args={[0.05, 0.1, 8]} />
          <meshStandardMaterial color={color} />
        </mesh>
        <mesh position={[0, -1.1, 0]}>
          <cylinderGeometry args={[0.005, 0.005, 1.5, 6]} />
          <meshStandardMaterial color="#888" />
        </mesh>
      </group>
    </Float>
  );
}

function Banner() {
  const letters = "HAPPY BIRTHDAY".split("");
  return (
    <group position={[0, 4.5, -4.8]}>
      {letters.map((l, i) => {
        const x = (i - letters.length / 2) * 0.5 + 0.25;
        const y = -Math.abs(i - letters.length / 2) * 0.08;
        return (
          <group key={i} position={[x, y, 0]}>
            <mesh>
              <planeGeometry args={[0.45, 0.55]} />
              <meshStandardMaterial color={i % 2 ? "#ff5ca8" : "#ffb6d5"} side={THREE.DoubleSide} />
            </mesh>
            <Text
              position={[0, 0, 0.015]}
              fontSize={0.32}
              color="white"
              anchorX="center"
              anchorY="middle"
            >
              {l}
            </Text>
          </group>
        );
      })}
    </group>
  );
}

function Wardrobe({
  isOpen,
  onToggle,
  onOpenGift,
  onTriggerConfetti,
}: {
  isOpen: boolean;
  onToggle: () => void;
  onOpenGift?: (index: number) => void;
  onTriggerConfetti?: (position: [number, number, number]) => void;
}) {
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const dressRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [dressHovered, setDressHovered] = useState(false);
  const [giftHovered, setGiftHovered] = useState(false);
  const [dressSwing, setDressSwing] = useState(false);
  const swingTime = useRef(0);

  useEffect(() => {
    document.body.style.cursor = (hovered || dressHovered || giftHovered) ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered, dressHovered, giftHovered]);

  useFrame((state, delta) => {
    if (leftDoorRef.current && rightDoorRef.current) {
      const targetLeft = isOpen ? 1.4 : 0;
      const targetRight = isOpen ? -1.4 : 0;
      leftDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        leftDoorRef.current.rotation.y,
        targetLeft,
        10 * delta
      );
      rightDoorRef.current.rotation.y = THREE.MathUtils.lerp(
        rightDoorRef.current.rotation.y,
        targetRight,
        10 * delta
      );
    }

    if (dressSwing && dressRef.current) {
      swingTime.current += delta * 15;
      dressRef.current.rotation.z = Math.sin(swingTime.current) * 0.15;
      if (swingTime.current > Math.PI * 4) {
        dressRef.current.rotation.z = 0;
        setDressSwing(false);
        swingTime.current = 0;
      }
    }
  });

  return (
    <group
      position={[-4.1, 0, -4.1]}
      rotation={[0, Math.PI / 4, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
    >
      {/* Hollow Wardrobe Frame Panels */}
      {/* Back Wall */}
      <mesh position={[0, 1.5, -0.375]} castShadow>
        <boxGeometry args={[1.4, 3.0, 0.05]} />
        <meshStandardMaterial color={hovered ? "#fca9cc" : "#f5b8d0"} />
      </mesh>
      {/* Left Wall */}
      <mesh position={[-0.725, 1.5, 0]} castShadow>
        <boxGeometry args={[0.05, 3.0, 0.8]} />
        <meshStandardMaterial color={hovered ? "#fca9cc" : "#f5b8d0"} />
      </mesh>
      {/* Right Wall */}
      <mesh position={[0.725, 1.5, 0]} castShadow>
        <boxGeometry args={[0.05, 3.0, 0.8]} />
        <meshStandardMaterial color={hovered ? "#fca9cc" : "#f5b8d0"} />
      </mesh>
      {/* Top Wall */}
      <mesh position={[0, 2.975, 0]} castShadow>
        <boxGeometry args={[1.4, 0.05, 0.8]} />
        <meshStandardMaterial color={hovered ? "#fca9cc" : "#f5b8d0"} />
      </mesh>
      {/* Bottom Wall */}
      <mesh position={[0, 0.025, 0]} castShadow>
        <boxGeometry args={[1.4, 0.05, 0.8]} />
        <meshStandardMaterial color={hovered ? "#fca9cc" : "#f5b8d0"} />
      </mesh>
      
      {/* Inside Wardrobe Contents */}
      <group position={[0, 1.5, 0.15]}>
        {/* Hanger bar */}
        <mesh position={[0, 1.1, -0.15]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.015, 0.015, 1.3, 8]} />
          <meshStandardMaterial color="#bbb" />
        </mesh>
        
        {/* Cute hanging dress */}
        <group
          ref={dressRef}
          position={[-0.2, 0.4, -0.15]}
          scale={dressHovered && isOpen ? [1.08, 1.08, 1.08] : [1, 1, 1]}
          onPointerOver={(e) => {
            if (!isOpen) return;
            e.stopPropagation();
            setDressHovered(true);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setDressHovered(false);
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (!isOpen) return;
            SoundEffects.playPop();
            setDressSwing(true);
            swingTime.current = 0;
          }}
        >
          <mesh position={[0, 0.4, 0]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.08, 0.01, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#888" />
          </mesh>
          <mesh castShadow position={[0, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.24, 0.6, 12]} />
            <meshStandardMaterial color={dressHovered && isOpen ? "#ffa3c7" : "#ffd6e7"} />
          </mesh>
        </group>
        
        {/* Hidden golden gift box */}
        <group
          position={[0.3, -1.0, -0.15]}
          rotation={[0, 0.3, 0]}
          scale={giftHovered && isOpen ? [1.08, 1.08, 1.08] : [1, 1, 1]}
          onPointerOver={(e) => {
            if (!isOpen) return;
            e.stopPropagation();
            setGiftHovered(true);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setGiftHovered(false);
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (!isOpen) return;
            if (onOpenGift) {
              onOpenGift(5);
            }
            if (onTriggerConfetti) {
              onTriggerConfetti([-3.9, 1.0, -3.9]);
            }
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.3, 0.3]} />
            <meshStandardMaterial color={giftHovered && isOpen ? "#ffe094" : "#ffd166"} roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.31, 0.04, 0.31]} />
            <meshStandardMaterial color="#ff5ca8" />
          </mesh>
          <GiftBow position={[0, 0.18, 0]} scale={0.5} color="#ff5ca8" />
        </group>
      </group>

      {/* Left Door hinge group (pivots at x = -0.7) */}
      <group
        ref={leftDoorRef}
        position={[-0.7, 1.5, 0.4]}
      >
        {/* Left Door Panel */}
        <mesh position={[0.35, 0, 0.01]} castShadow>
          <boxGeometry args={[0.7, 2.8, 0.02]} />
          <meshStandardMaterial color={hovered ? "#ffe8f0" : "#fff"} />
        </mesh>
        {/* Left Knob */}
        <mesh position={[0.55, 0, 0.03]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial color="#ff5ca8" />
        </mesh>
      </group>

      {/* Right Door hinge group (pivots at x = 0.7) */}
      <group
        ref={rightDoorRef}
        position={[0.7, 1.5, 0.4]}
      >
        {/* Right Door Panel */}
        <mesh position={[-0.35, 0, 0.01]} castShadow>
          <boxGeometry args={[0.7, 2.8, 0.02]} />
          <meshStandardMaterial color={hovered ? "#ffe8f0" : "#fff"} />
        </mesh>
        {/* Right Knob */}
        <mesh position={[-0.55, 0, 0.03]}>
          <sphereGeometry args={[0.04, 12, 12]} />
          <meshStandardMaterial color="#ff5ca8" />
        </mesh>
      </group>
    </group>
  );
}

function Girl({ position = [0, 0, 0] as [number, number, number], rotation = 0 }) {
  // Cute stylized girl with twin tails and a party dress
  const skin = "#ffe0c4";
  const hair = "#5a2a1a";
  const hairHi = "#e89674"; // Warm glossy highlight
  const dress = "#ff5ca8";
  const dressDark = "#d63384";
  const trim = "#fff0f5";
  const gold = "#ffd166";

  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const armWaveRef = useRef<THREE.Group>(null);
  const eyeGroupRef = useRef<THREE.Group>(null);
  
  // Hair refs for smooth straight hair swaying
  const backHairRef = useRef<THREE.Group>(null);
  const leftSideLockRef = useRef<THREE.Group>(null);
  const rightSideLockRef = useRef<THREE.Group>(null);

  const [hovered, setHovered] = useState(false);
  const blinkTimer = useRef(0);
  const [blinking, setBlinking] = useState(false);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    
    // 1. Breathing / swaying (idle animation)
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 2) * 0.015;
      groupRef.current.rotation.z = Math.sin(t * 1.5) * 0.01;
    }
    
    // 2. Head Bobbing & Hover Tilt
    if (headRef.current) {
      const idleRotationX = Math.sin(t * 2) * 0.02;
      const idleRotationY = Math.cos(t * 1) * 0.015;
      
      if (hovered) {
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, 0.1, 0.1);
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, -0.15, 0.1);
        headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, 0.08, 0.1);
      } else {
        headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, idleRotationX, 0.1);
        headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, idleRotationY, 0.1);
        headRef.current.rotation.z = THREE.MathUtils.lerp(headRef.current.rotation.z, 0, 0.1);
      }
    }

    // 3. Waving Arm Animation (Right Arm)
    if (armWaveRef.current) {
      if (hovered) {
        armWaveRef.current.rotation.z = -1.2 + Math.sin(t * 15) * 0.3;
        armWaveRef.current.rotation.x = 0.4 + Math.cos(t * 10) * 0.15;
      } else {
        armWaveRef.current.rotation.z = THREE.MathUtils.lerp(armWaveRef.current.rotation.z, -0.35, 0.1);
        armWaveRef.current.rotation.x = THREE.MathUtils.lerp(armWaveRef.current.rotation.x, 0, 0.1);
      }
    }

    // Dynamic smooth hair swaying
    if (backHairRef.current) {
      backHairRef.current.rotation.x = 0.08 + Math.sin(t * 2.5) * 0.02;
      backHairRef.current.rotation.z = Math.cos(t * 1.8) * 0.015;
    }
    if (leftSideLockRef.current) {
      leftSideLockRef.current.rotation.z = 0.08 + Math.sin(t * 3) * 0.015;
      leftSideLockRef.current.rotation.x = Math.cos(t * 2) * 0.01;
    }
    if (rightSideLockRef.current) {
      rightSideLockRef.current.rotation.z = -0.08 - Math.sin(t * 3 + 0.8) * 0.015;
      rightSideLockRef.current.rotation.x = Math.cos(t * 2) * 0.01;
    }

    // 4. Blinking eye mechanism
    blinkTimer.current += delta;
    if (blinkTimer.current > 3.5) {
      setBlinking(true);
      if (blinkTimer.current > 3.65) {
        setBlinking(false);
        blinkTimer.current = 0;
      }
    }
    
    if (eyeGroupRef.current) {
      eyeGroupRef.current.scale.y = blinking ? 0.15 : 1;
    }
  });

  return (
    <group 
      position={position} 
      rotation={[0, rotation, 0]}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <group ref={groupRef}>
        {/* Shoes */}
        <mesh position={[-0.09, 0.06, 0.06]} castShadow>
          <boxGeometry args={[0.13, 0.08, 0.18]} />
          <meshStandardMaterial color={dressDark} roughness={0.4} />
        </mesh>
        <mesh position={[0.09, 0.06, 0.06]} castShadow>
          <boxGeometry args={[0.13, 0.08, 0.18]} />
          <meshStandardMaterial color={dressDark} roughness={0.4} />
        </mesh>
        {[-0.09, 0.09].map((x) => (
          <mesh key={`shoe-bow-${x}`} position={[x, 0.11, 0.15]} castShadow>
            <torusGeometry args={[0.03, 0.01, 8, 12]} />
            <meshStandardMaterial color={trim} />
          </mesh>
        ))}

        {/* Stockings */}
        <mesh position={[-0.09, 0.35, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.5, 14]} />
          <meshStandardMaterial color="#fff" roughness={0.6} />
        </mesh>
        <mesh position={[0.09, 0.35, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 0.5, 14]} />
          <meshStandardMaterial color="#fff" roughness={0.6} />
        </mesh>

        {/* Layered Dress Skirt */}
        {/* Layer 1: White frilly petticoat underlay */}
        <mesh position={[0, 0.56, 0]} scale={[1.02, 0.36, 1.02]} castShadow>
          <sphereGeometry args={[0.42, 32, 12, 0, Math.PI * 2, 0.1, Math.PI / 2]} />
          <meshStandardMaterial color={trim} roughness={0.8} />
        </mesh>
        {/* Layer 2: Main pink skirt */}
        <mesh position={[0, 0.76, 0]} scale={[1, 0.72, 1]} castShadow>
          <sphereGeometry args={[0.43, 32, 16, 0, Math.PI * 2, 0.2, Math.PI / 2]} />
          <meshStandardMaterial color={dress} roughness={0.4} />
        </mesh>
        {/* Layer 3: Transparent Pink Lace Over-skirt */}
        <mesh position={[0, 0.68, 0]} scale={[1.04, 0.45, 1.04]} castShadow>
          <sphereGeometry args={[0.38, 32, 12, 0, Math.PI * 2, 0.12, Math.PI / 2]} />
          <meshStandardMaterial color="#ffc2eb" transparent opacity={0.75} roughness={0.15} metalness={0.05} />
        </mesh>
        
        {/* Skirt pearls */}
        {Array.from({ length: 16 }).map((_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return (
            <mesh
              key={`girl-skirt-pearl-${i}`}
              position={[Math.cos(a) * 0.36, 0.58, Math.sin(a) * 0.36]}
              castShadow
            >
              <sphereGeometry args={[0.025, 10, 10]} />
              <meshStandardMaterial color={trim} roughness={0.3} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.02, 10, 40]} />
          <meshStandardMaterial color={trim} />
        </mesh>

        {/* Waist Belt with Gold Buckle */}
        <mesh position={[0, 0.95, 0]}>
          <torusGeometry args={[0.16, 0.02, 8, 24]} />
          <meshStandardMaterial color={dressDark} />
        </mesh>
        <mesh position={[0, 0.95, 0.17]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.05, 0.05, 0.02]} />
          <meshStandardMaterial color={gold} metalness={0.8} roughness={0.2} />
        </mesh>

        {/* Front Waist Bow */}
        <group position={[0, 0.95, 0.18]}>
          <mesh castShadow>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color={dressDark} />
          </mesh>
          <mesh position={[-0.05, 0.02, 0.01]} rotation={[0, 0, -0.2]} castShadow>
            <torusGeometry args={[0.045, 0.015, 6, 12]} />
            <meshStandardMaterial color={dressDark} />
          </mesh>
          <mesh position={[0.05, 0.02, 0.01]} rotation={[0, 0, 0.2]} castShadow>
            <torusGeometry args={[0.045, 0.015, 6, 12]} />
            <meshStandardMaterial color={dressDark} />
          </mesh>
        </group>

        {/* Back Dress Bow */}
        <group position={[0, 0.95, -0.18]} rotation={[0, Math.PI, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color={dressDark} />
          </mesh>
          <mesh position={[-0.08, 0.04, 0.02]} rotation={[0, 0, -0.3]} castShadow>
            <torusGeometry args={[0.07, 0.025, 8, 16]} />
            <meshStandardMaterial color={dressDark} />
          </mesh>
          <mesh position={[0.08, 0.04, 0.02]} rotation={[0, 0, 0.3]} castShadow>
            <torusGeometry args={[0.07, 0.025, 8, 16]} />
            <meshStandardMaterial color={dressDark} />
          </mesh>
          <mesh position={[-0.06, -0.12, 0.01]} rotation={[0, 0, 0.4]} castShadow>
            <boxGeometry args={[0.04, 0.2, 0.01]} />
            <meshStandardMaterial color={dressDark} />
          </mesh>
          <mesh position={[0.06, -0.12, 0.01]} rotation={[0, 0, -0.4]} castShadow>
            <boxGeometry args={[0.04, 0.2, 0.01]} />
            <meshStandardMaterial color={dressDark} />
          </mesh>
        </group>

        {/* Torso & Corset Details */}
        <mesh position={[0, 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.16, 0.35, 18]} />
          <meshStandardMaterial color={dress} roughness={0.5} />
        </mesh>
        {/* Corset Striped Details */}
        {[-0.03, 0, 0.03].map((x) => (
          <mesh key={`corset-lace-${x}`} position={[x, 1.1, 0.13]} castShadow>
            <boxGeometry args={[0.008, 0.22, 0.01]} />
            <meshStandardMaterial color={trim} />
          </mesh>
        ))}
        {[-0.06, 0, 0.06].map((x) => (
          <mesh key={`bodice-gem-${x}`} position={[x, 1.01, 0.15]} castShadow>
            <sphereGeometry args={[0.015, 10, 10]} />
            <meshStandardMaterial color={gold} emissive="#ffae00" emissiveIntensity={0.25} metalness={0.8} />
          </mesh>
        ))}

        {/* Frilly Collar */}
        <group position={[0, 1.27, 0]}>
          <mesh>
            <torusGeometry args={[0.12, 0.02, 8, 20]} />
            <meshStandardMaterial color={trim} />
          </mesh>
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <mesh key={`frill-${i}`} position={[Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12]} castShadow>
                <sphereGeometry args={[0.02, 8, 8]} />
                <meshStandardMaterial color={trim} />
              </mesh>
            );
          })}
        </group>

        {/* Left Hierarchical Arm & Hand */}
        <group position={[-0.18, 1.22, 0]}>
          {/* Puff sleeve */}
          <mesh castShadow>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color={dress} roughness={0.3} />
          </mesh>
          {/* Upper arm */}
          <mesh position={[-0.04, -0.08, 0]} rotation={[0, 0, 0.35]} castShadow>
            <capsuleGeometry args={[0.042, 0.16, 8, 12]} />
            <meshStandardMaterial color={skin} />
          </mesh>
          {/* Forearm & Hand */}
          <group position={[-0.09, -0.18, 0.02]} rotation={[0.2, 0, 0.1]}>
            <mesh castShadow>
              <capsuleGeometry args={[0.038, 0.14, 8, 12]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Detailed Left Hand with curled fingers */}
            <mesh position={[0, -0.09, 0]} castShadow>
              <sphereGeometry args={[0.042, 12, 12]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Thumb */}
            <mesh position={[0.02, -0.08, 0.015]} rotation={[-0.2, 0.5, 0]} castShadow>
              <capsuleGeometry args={[0.009, 0.02, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Index finger */}
            <mesh position={[-0.012, -0.11, 0.022]} rotation={[0.4, 0.1, 0]} castShadow>
              <capsuleGeometry args={[0.008, 0.024, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Middle finger */}
            <mesh position={[0.002, -0.115, 0.018]} rotation={[0.5, 0, 0]} castShadow>
              <capsuleGeometry args={[0.008, 0.026, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Ring finger */}
            <mesh position={[0.016, -0.115, 0.01]} rotation={[0.6, -0.1, 0]} castShadow>
              <capsuleGeometry args={[0.008, 0.024, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Pinky finger */}
            <mesh position={[0.026, -0.105, 0.002]} rotation={[0.7, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.007, 0.02, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
          </group>
        </group>

        {/* Right Hierarchical Arm & Hand (Ref for waving) */}
        <group ref={armWaveRef} position={[0.18, 1.22, 0]}>
          {/* Puff sleeve */}
          <mesh castShadow>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial color={dress} roughness={0.3} />
          </mesh>
          {/* Upper arm */}
          <mesh position={[0.04, -0.08, 0]} rotation={[0, 0, -0.35]} castShadow>
            <capsuleGeometry args={[0.042, 0.16, 8, 12]} />
            <meshStandardMaterial color={skin} />
          </mesh>
          {/* Forearm & Hand */}
          <group position={[0.09, -0.18, 0.02]} rotation={[-0.2, 0, -0.1]}>
            <mesh castShadow>
              <capsuleGeometry args={[0.038, 0.14, 8, 12]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Detailed Right Hand with spread waving fingers */}
            <mesh position={[0, -0.09, 0]} castShadow>
              <sphereGeometry args={[0.042, 12, 12]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Thumb */}
            <mesh position={[-0.022, -0.08, 0.015]} rotation={[0, -0.4, -0.2]} castShadow>
              <capsuleGeometry args={[0.009, 0.02, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Index finger */}
            <mesh position={[-0.018, -0.115, 0.01]} rotation={[0, 0.15, 0.2]} castShadow>
              <capsuleGeometry args={[0.008, 0.026, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Middle finger */}
            <mesh position={[0.002, -0.12, 0.005]} rotation={[0, 0, 0]} castShadow>
              <capsuleGeometry args={[0.008, 0.028, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Ring finger */}
            <mesh position={[0.022, -0.115, 0.005]} rotation={[0, -0.15, -0.2]} castShadow>
              <capsuleGeometry args={[0.008, 0.026, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
            {/* Pinky finger */}
            <mesh position={[0.034, -0.105, 0.01]} rotation={[0, -0.3, -0.4]} castShadow>
              <capsuleGeometry args={[0.007, 0.022, 4, 8]} />
              <meshStandardMaterial color={skin} />
            </mesh>
          </group>
        </group>

        {/* Neck */}
        <mesh position={[0, 1.34, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.07, 10]} />
          <meshStandardMaterial color={skin} />
        </mesh>

        {/* Head and Face (Ref for bobbing/tilting) */}
        <group ref={headRef} position={[0, 1.5, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.17, 28, 28]} />
            <meshStandardMaterial color={skin} roughness={0.6} />
          </mesh>
          
          {/* Ears */}
          <mesh position={[-0.17, 0, 0]} castShadow>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color={skin} />
          </mesh>
          <mesh position={[0.17, 0, 0]} castShadow>
            <sphereGeometry args={[0.035, 10, 10]} />
            <meshStandardMaterial color={skin} />
          </mesh>

          {/* Hair cap */}
          <mesh position={[0, 0.05, -0.025]} scale={[1.08, 0.95, 1.04]} castShadow>
            <sphereGeometry args={[0.19, 32, 24]} />
            <meshStandardMaterial color={hair} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.07, -0.12]} scale={[0.95, 1.25, 0.7]} castShadow>
            <sphereGeometry args={[0.18, 24, 20]} />
            <meshStandardMaterial color={hair} roughness={0.7} />
          </mesh>

          {/* Angel Halo Highlight */}
          <mesh position={[0, 0.18, 0.05]} rotation={[0.4, 0, 0]}>
            <torusGeometry args={[0.13, 0.008, 8, 24]} />
            <meshStandardMaterial color={gold} emissive={gold} emissiveIntensity={0.5} transparent opacity={0.8} />
          </mesh>

          {/* Star Hairpins */}
          <mesh position={[-0.08, 0.12, 0.14]} rotation={[0, 0, 0.4]}>
            <coneGeometry args={[0.02, 0.04, 5]} />
            <meshStandardMaterial color={gold} metalness={0.9} roughness={0.1} />
          </mesh>
          <mesh position={[0.08, 0.12, 0.14]} rotation={[0, 0, -0.4]}>
            <coneGeometry args={[0.02, 0.04, 5]} />
            <meshStandardMaterial color={gold} metalness={0.9} roughness={0.1} />
          </mesh>

          {/* Forehead hair volume base */}
          <mesh position={[0, 0.09, 0.09]} scale={[1.1, 0.45, 0.8]} castShadow>
            <sphereGeometry args={[0.16, 24, 16]} />
            <meshStandardMaterial color={hair} roughness={0.6} />
          </mesh>

          {/* Smooth side-swept bangs */}
          <group position={[0, 0.03, 0.12]}>
            {/* Main swept lock 1 */}
            <mesh position={[-0.05, 0.02, 0.03]} rotation={[0.1, 0.1, 0.45]} castShadow>
              <capsuleGeometry args={[0.028, 0.12, 6, 10]} />
              <meshStandardMaterial color={hair} roughness={0.5} />
            </mesh>
            {/* Main swept lock 2 */}
            <mesh position={[0.02, 0.03, 0.03]} rotation={[0.1, 0.05, 0.6]} castShadow>
              <capsuleGeometry args={[0.025, 0.1, 6, 10]} />
              <meshStandardMaterial color={hair} roughness={0.5} />
            </mesh>
            {/* Main swept lock 3 (right side) */}
            <mesh position={[0.08, 0.05, 0.02]} rotation={[0.1, 0, 0.75]} castShadow>
              <capsuleGeometry args={[0.02, 0.08, 6, 10]} />
              <meshStandardMaterial color={hair} roughness={0.5} />
            </mesh>
            {/* Outer frame lock left */}
            <mesh position={[-0.1, 0.0, 0.02]} rotation={[0.15, 0.1, 0.2]} castShadow>
              <capsuleGeometry args={[0.03, 0.14, 6, 10]} />
              <meshStandardMaterial color={hair} roughness={0.5} />
            </mesh>
          </group>

          {/* Dynamic face-framing side-locks */}
          <group ref={leftSideLockRef} position={[-0.16, -0.05, 0.08]} rotation={[0.1, 0, 0.1]}>
            <mesh castShadow>
              <capsuleGeometry args={[0.03, 0.28, 6, 10]} />
              <meshStandardMaterial color={hair} roughness={0.6} />
            </mesh>
          </group>
          <group ref={rightSideLockRef} position={[0.16, -0.05, 0.08]} rotation={[0.1, 0, -0.1]}>
            <mesh castShadow>
              <capsuleGeometry args={[0.03, 0.28, 6, 10]} />
              <meshStandardMaterial color={hair} roughness={0.6} />
            </mesh>
          </group>

          {/* Long straight back hair (swaying group) */}
          <group ref={backHairRef} position={[0, -0.08, -0.12]}>
            {/* Main central back hair mass */}
            <mesh castShadow scale={[1.3, 1, 0.4]}>
              <capsuleGeometry args={[0.12, 0.52, 6, 12]} />
              <meshStandardMaterial color={hair} roughness={0.6} />
            </mesh>
            {/* Left layer */}
            <mesh position={[-0.08, -0.08, 0.02]} rotation={[0, 0, 0.08]} scale={[1.2, 1, 0.4]} castShadow>
              <capsuleGeometry args={[0.08, 0.48, 6, 12]} />
              <meshStandardMaterial color={hair} roughness={0.6} />
            </mesh>
            {/* Right layer */}
            <mesh position={[0.08, -0.08, 0.02]} rotation={[0, 0, -0.08]} scale={[1.2, 1, 0.4]} castShadow>
              <capsuleGeometry args={[0.08, 0.48, 6, 12]} />
              <meshStandardMaterial color={hair} roughness={0.6} />
            </mesh>
            {/* Outer highlighting strands */}
            <mesh position={[-0.14, -0.12, 0.01]} rotation={[0, 0, 0.15]} scale={[1, 1, 0.3]} castShadow>
              <capsuleGeometry args={[0.05, 0.4, 6, 10]} />
              <meshStandardMaterial color={hair} roughness={0.6} />
            </mesh>
            <mesh position={[0.14, -0.12, 0.01]} rotation={[0, 0, -0.15]} scale={[1, 1, 0.3]} castShadow>
              <capsuleGeometry args={[0.05, 0.4, 6, 10]} />
              <meshStandardMaterial color={hair} roughness={0.6} />
            </mesh>
          </group>

          {/* Crown */}
          <group position={[0, 0.24, 0.03]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.08, 0.012, 8, 18]} />
              <meshStandardMaterial color={gold} emissive="#ffae00" emissiveIntensity={0.3} metalness={0.9} roughness={0.1} />
            </mesh>
            {[-0.06, 0, 0.06].map((x, i) => (
              <mesh key={`crown-point-${i}`} position={[x, 0.04 + (i === 1 ? 0.02 : 0), 0]} castShadow>
                <coneGeometry args={[0.028, i === 1 ? 0.11 : 0.08, 6]} />
                <meshStandardMaterial color={gold} emissive="#ffae00" emissiveIntensity={0.4} metalness={0.9} roughness={0.1} />
              </mesh>
            ))}
            <mesh position={[0, 0.06, 0]}>
              <sphereGeometry args={[0.018, 10, 10]} />
              <meshStandardMaterial color="#ff5ca8" emissive="#ff5ca8" emissiveIntensity={0.4} />
            </mesh>
            {/* Additional Crown Gems */}
            <mesh position={[0, 0.12, 0]}>
              <sphereGeometry args={[0.015, 8, 8]} />
              <meshStandardMaterial color="#ff5ca8" emissive="#ff5ca8" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[-0.06, 0.1, 0]}>
              <sphereGeometry args={[0.012, 8, 8]} />
              <meshStandardMaterial color="#9ec5ff" emissive="#9ec5ff" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[0.06, 0.1, 0]}>
              <sphereGeometry args={[0.012, 8, 8]} />
              <meshStandardMaterial color="#9ec5ff" emissive="#9ec5ff" emissiveIntensity={0.6} />
            </mesh>
          </group>

          {/* Eyelashes */}
          {[-0.078, 0.078].map((x) => (
            <mesh
              key={`girl-lash-${x}`}
              position={[x, 0.015, 0.172]}
              rotation={[0, 0, x < 0 ? 0.25 : -0.25]}
            >
              <torusGeometry args={[0.023, 0.003, 6, 12, Math.PI]} />
              <meshStandardMaterial color="#1a1a1a" />
            </mesh>
          ))}

          {/* Eyes (Blinking Group Ref) */}
          <group ref={eyeGroupRef} position={[0, 0, 0.155]}>
            <mesh position={[-0.06, 0, 0]}>
              <sphereGeometry args={[0.025, 12, 12]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.1} />
            </mesh>
            <mesh position={[0.06, 0, 0]}>
              <sphereGeometry args={[0.025, 12, 12]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.1} />
            </mesh>
            {/* Sparkly eye highlights */}
            <mesh position={[-0.052, 0.008, 0.017]}>
              <sphereGeometry args={[0.008, 8, 8]} />
              <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[0.068, 0.008, 0.017]}>
              <sphereGeometry args={[0.008, 8, 8]} />
              <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.6} />
            </mesh>
          </group>

          {/* Cheeks (Blushing) */}
          <mesh position={[-0.085, -0.04, 0.15]}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshStandardMaterial color="#ff9ec7" transparent opacity={0.8} />
          </mesh>
          <mesh position={[0.085, -0.04, 0.15]}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshStandardMaterial color="#ff9ec7" transparent opacity={0.8} />
          </mesh>

          {/* Cute Nose */}
          <mesh position={[0, -0.025, 0.17]} scale={[1, 0.8, 0.8]}>
            <sphereGeometry args={[0.015, 8, 8]} />
            <meshStandardMaterial color={skin} />
          </mesh>

          {/* Smile */}
          <mesh position={[0, -0.06, 0.155]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.022, 0.005, 6, 12, Math.PI]} />
            <meshStandardMaterial color="#c2185b" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Rose({
  color,
  position,
  rotation,
}: {
  color: string;
  position: [number, number, number];
  rotation: [number, number, number];
}) {
  return (
    <group position={position} rotation={rotation}>
      {/* Rose center bud */}
      <mesh castShadow>
        <coneGeometry args={[0.028, 0.065, 8]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      {/* Petal layer 1 (inner wrap) */}
      {Array.from({ length: 3 }).map((_, j) => {
        const a = (j / 3) * Math.PI * 2;
        return (
          <mesh
            key={`petal-i-${j}`}
            position={[Math.cos(a) * 0.012, 0.015, Math.sin(a) * 0.012]}
            rotation={[0.25, -a, 0.1]}
            scale={[1, 1.2, 0.4]}
            castShadow
          >
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        );
      })}
      {/* Petal layer 2 (outer flare) */}
      {Array.from({ length: 4 }).map((_, j) => {
        const a = (j / 4) * Math.PI * 2 + 0.4;
        return (
          <mesh
            key={`petal-o-${j}`}
            position={[Math.cos(a) * 0.022, 0.008, Math.sin(a) * 0.022]}
            rotation={[0.4, -a, 0.2]}
            scale={[1.2, 1.3, 0.3]}
            castShadow
          >
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        );
      })}
    </group>
  );
}

function Boy({
  position = [0, 0, 0] as [number, number, number],
  rotation = 0,
  onOpenGift,
}: {
  position?: [number, number, number];
  rotation?: number;
  onOpenGift: (index: number) => void;
}) {
  const skin = "#ffd0b0";
  const hair = "#2b1d12";
  const shirt = "#6aa9ff";
  const shirtDark = "#3b7dd9";
  const pants = "#2a4a7a";
  const jacket = "#ffffff";

  const boyGroupRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const eyeGroupRef = useRef<THREE.Group>(null);

  const blinkTimer = useRef(0);
  const [blinking, setBlinking] = useState(false);
  const [hoveredBox, setHoveredBox] = useState(false);

  useEffect(() => {
    document.body.style.cursor = hoveredBox ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredBox]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    
    // 1. Breathing / swaying (idle animation)
    if (groupRef.current) {
      groupRef.current.position.y = Math.sin(t * 1.8 + 1) * 0.012;
      groupRef.current.rotation.z = Math.sin(t * 1.2 + 0.5) * 0.008;
    }
    
    // 2. Head Bobbing
    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 1.8) * 0.015;
      headRef.current.rotation.y = Math.cos(t * 0.9) * 0.01;
    }

    // 3. Blinking eye mechanism
    blinkTimer.current += delta;
    if (blinkTimer.current > 4.2) {
      setBlinking(true);
      if (blinkTimer.current > 4.35) {
        setBlinking(false);
        blinkTimer.current = 0;
      }
    }
    
    if (eyeGroupRef.current) {
      eyeGroupRef.current.scale.y = blinking ? 0.15 : 1;
    }
    
    // Camera-angle-based visibility: boy is only visible when camera rotates to his side
    if (boyGroupRef.current) {
      boyGroupRef.current.visible = state.camera.position.x < -4.8;
    }
  });

  return (
    <group ref={boyGroupRef} position={position} rotation={[0, rotation, 0]}>
      <group ref={groupRef}>
        {/* Shoes */}
        <mesh position={[-0.1, 0.04, 0.06]} castShadow>
          <boxGeometry args={[0.16, 0.08, 0.24]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.4} />
        </mesh>
        <mesh position={[0.1, 0.04, 0.06]} castShadow>
          <boxGeometry args={[0.16, 0.08, 0.24]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.4} />
        </mesh>

        {/* Legs */}
        <mesh position={[-0.1, 0.42, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.6, 8, 12]} />
          <meshStandardMaterial color={pants} roughness={0.6} />
        </mesh>
        <mesh position={[0.1, 0.42, 0]} castShadow>
          <capsuleGeometry args={[0.08, 0.6, 8, 12]} />
          <meshStandardMaterial color={pants} roughness={0.6} />
        </mesh>

        {/* Belt with Gold Buckle */}
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[0.42, 0.05, 0.24]} />
          <meshStandardMaterial color="#3a2418" />
        </mesh>
        <mesh position={[0, 0.82, 0.125]}>
          <boxGeometry args={[0.08, 0.06, 0.015]} />
          <meshStandardMaterial color="#ffd166" metalness={0.8} roughness={0.2} />
        </mesh>

        {/* Torso (White shirt underlay) */}
        <mesh position={[0, 1.05, 0]} scale={[1, 1, 0.92]} castShadow>
          <boxGeometry args={[0.42, 0.55, 0.24]} />
          <meshStandardMaterial color="#fff" roughness={0.5} />
        </mesh>
        
        {/* Waistcoat/Vest (Dark blue) */}
        <mesh position={[0, 1.03, 0.02]} scale={[0.96, 0.95, 0.96]} castShadow>
          <boxGeometry args={[0.4, 0.5, 0.24]} />
          <meshStandardMaterial color={pants} roughness={0.55} />
        </mesh>

        {/* Open Suit Jacket Over Torso */}
        <mesh position={[-0.15, 1.07, 0.13]} rotation={[0, 0, -0.06]} castShadow>
          <boxGeometry args={[0.11, 0.58, 0.035]} />
          <meshStandardMaterial color={jacket} roughness={0.45} />
        </mesh>
        <mesh position={[0.15, 1.07, 0.13]} rotation={[0, 0, 0.06]} castShadow>
          <boxGeometry args={[0.11, 0.58, 0.035]} />
          <meshStandardMaterial color={jacket} roughness={0.45} />
        </mesh>
        
        {/* Jacket Lapels */}
        <mesh position={[-0.13, 1.22, 0.14]} rotation={[0.2, 0, -0.15]} castShadow>
          <boxGeometry args={[0.04, 0.2, 0.02]} />
          <meshStandardMaterial color={jacket} roughness={0.4} />
        </mesh>
        <mesh position={[0.13, 1.22, 0.14]} rotation={[0.2, 0, 0.15]} castShadow>
          <boxGeometry args={[0.04, 0.2, 0.02]} />
          <meshStandardMaterial color={jacket} roughness={0.4} />
        </mesh>

        {/* Shirt Collar */}
        <group position={[0, 1.3, 0.12]}>
          <mesh rotation={[0.2, 0, 0.4]}>
            <boxGeometry args={[0.08, 0.05, 0.02]} />
            <meshStandardMaterial color="#fff" />
          </mesh>
          <mesh rotation={[0.2, 0, -0.4]}>
            <boxGeometry args={[0.08, 0.05, 0.02]} />
            <meshStandardMaterial color="#fff" />
          </mesh>
        </group>

        {/* Pink Necktie */}
        <group position={[0, 1.18, 0.13]}>
          <mesh castShadow>
            <coneGeometry args={[0.03, 0.18, 4]} />
            <meshStandardMaterial color="#ff5ca8" />
          </mesh>
          <mesh position={[0, 0.09, 0.01]} castShadow>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial color="#ff5ca8" />
          </mesh>
        </group>

        {/* Vest Stripe detail */}
        <mesh position={[0, 1.05, 0.135]}>
          <boxGeometry args={[0.38, 0.04, 0.01]} />
          <meshStandardMaterial color={shirtDark} />
        </mesh>

        {/* Gold Buttons on Jacket */}
        <mesh position={[-0.16, 0.98, 0.15]}>
          <sphereGeometry args={[0.015, 8, 8]} />
          <meshStandardMaterial color="#ffd166" metalness={0.8} />
        </mesh>
        <mesh position={[0.16, 0.98, 0.15]}>
          <sphereGeometry args={[0.015, 8, 8]} />
          <meshStandardMaterial color="#ffd166" metalness={0.8} />
        </mesh>
        
        {/* Pocket Square */}
        <mesh position={[0.12, 1.18, 0.14]} rotation={[0, 0, -0.2]}>
          <boxGeometry args={[0.06, 0.06, 0.01]} />
          <meshStandardMaterial color="#ff5ca8" />
        </mesh>

        {/* Rose Lapel Pin */}
        <group position={[-0.12, 1.2, 0.16]}>
          <mesh>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshStandardMaterial color="#ff3366" />
          </mesh>
          <mesh position={[-0.015, -0.015, 0]} rotation={[0, 0, 0.5]}>
            <coneGeometry args={[0.01, 0.03, 4]} />
            <meshStandardMaterial color="#4d964d" />
          </mesh>
        </group>

        {/* Hierarchical Left Arm & Hand (Holding Gift Box!) */}
        <group position={[-0.24, 1.15, 0]}>
          <group rotation={[-0.7, 0.15, 0.1]}>
            {/* Upper arm */}
            <mesh position={[0, -0.09, 0]} castShadow>
              <capsuleGeometry args={[0.052, 0.18, 8, 12]} />
              <meshStandardMaterial color={jacket} />
            </mesh>
            {/* Elbow Joint */}
            <group position={[0, -0.2, 0]} rotation={[-0.4, 0, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.052, 10, 10]} />
                <meshStandardMaterial color={jacket} />
              </mesh>
              {/* Forearm */}
              <mesh position={[0, -0.08, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.16, 8, 12]} />
                <meshStandardMaterial color={jacket} />
              </mesh>
              {/* Hand (Wrist joint) */}
              <group position={[0, -0.17, 0]} rotation={[0.2, 0, 0.1]}>
                {/* White Shirt Cuff peeking out */}
                <mesh position={[0, 0.02, -0.01]}>
                  <cylinderGeometry args={[0.05, 0.05, 0.04, 10]} />
                  <meshStandardMaterial color="#fff" />
                </mesh>
                {/* Hand skin */}
                <mesh castShadow>
                  <sphereGeometry args={[0.048, 12, 12]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Curled grasping fingers wrapping the gift box */}
                {/* Thumb */}
                <mesh position={[0.024, -0.015, 0.025]} rotation={[0.4, -0.7, -0.15]} castShadow>
                  <capsuleGeometry args={[0.0095, 0.026, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Index finger */}
                <mesh position={[-0.022, -0.045, 0.038]} rotation={[1.1, 0.25, 0.1]} castShadow>
                  <capsuleGeometry args={[0.0085, 0.032, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Middle finger */}
                <mesh position={[-0.007, -0.052, 0.042]} rotation={[1.2, 0.08, 0.02]} castShadow>
                  <capsuleGeometry args={[0.0085, 0.035, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Ring finger */}
                <mesh position={[0.007, -0.052, 0.042]} rotation={[1.2, -0.08, -0.02]} castShadow>
                  <capsuleGeometry args={[0.0085, 0.035, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Pinky finger */}
                <mesh position={[0.022, -0.045, 0.038]} rotation={[1.1, -0.25, -0.1]} castShadow>
                  <capsuleGeometry args={[0.008, 0.03, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                
                {/* Held Gift Box (Child of Hand Group, offset so hand holds it naturally) */}
                <group
                  position={[0, -0.07, 0.09]}
                  rotation={[0.9, -0.15, -0.1]}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenGift(4); // 5th wish
                  }}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHoveredBox(true);
                  }}
                  onPointerOut={(e) => {
                    e.stopPropagation();
                    setHoveredBox(false);
                  }}
                  scale={hoveredBox ? 1.15 : 1}
                >
                  <mesh castShadow>
                    <boxGeometry args={[0.18, 0.18, 0.18]} />
                    <meshStandardMaterial color={hoveredBox ? "#ff9ec7" : "#ff7eb6"} roughness={0.3} metalness={0.1} />
                  </mesh>
                  <mesh>
                    <boxGeometry args={[0.19, 0.03, 0.19]} />
                    <meshStandardMaterial color="#ffd166" metalness={0.7} roughness={0.2} />
                  </mesh>
                  <mesh>
                    <boxGeometry args={[0.03, 0.19, 0.19]} />
                    <meshStandardMaterial color="#ffd166" metalness={0.7} roughness={0.2} />
                  </mesh>
                  {/* Premium Bow */}
                  <GiftBow position={[0, 0.10, 0]} scale={0.32} color="#ffd166" />
                </group>
              </group>
            </group>
          </group>
        </group>

        {/* Hierarchical Right Arm & Hand (Holding Bouquet!) */}
        <group position={[0.24, 1.15, 0]}>
          <group rotation={[-0.7, -0.15, -0.1]}>
            {/* Upper arm */}
            <mesh position={[0, -0.09, 0]} castShadow>
              <capsuleGeometry args={[0.052, 0.18, 8, 12]} />
              <meshStandardMaterial color={jacket} />
            </mesh>
            {/* Elbow Joint */}
            <group position={[0, -0.2, 0]} rotation={[-0.4, 0, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.052, 10, 10]} />
                <meshStandardMaterial color={jacket} />
              </mesh>
              {/* Forearm */}
              <mesh position={[0, -0.08, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.16, 8, 12]} />
                <meshStandardMaterial color={jacket} />
              </mesh>
              {/* Hand (Wrist joint) */}
              <group position={[0, -0.17, 0]} rotation={[0.2, 0, -0.1]}>
                {/* White Shirt Cuff peeking out */}
                <mesh position={[0, 0.02, -0.01]}>
                  <cylinderGeometry args={[0.05, 0.05, 0.04, 10]} />
                  <meshStandardMaterial color="#fff" />
                </mesh>
                {/* Hand skin */}
                <mesh castShadow>
                  <sphereGeometry args={[0.048, 12, 12]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Curled grasping fingers wrapping the bouquet handle */}
                {/* Thumb */}
                <mesh position={[-0.024, -0.015, 0.025]} rotation={[0.4, 0.7, 0.15]} castShadow>
                  <capsuleGeometry args={[0.0095, 0.026, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Index finger */}
                <mesh position={[0.022, -0.045, 0.038]} rotation={[1.1, -0.25, -0.1]} castShadow>
                  <capsuleGeometry args={[0.0085, 0.032, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Middle finger */}
                <mesh position={[0.007, -0.052, 0.042]} rotation={[1.2, -0.08, -0.02]} castShadow>
                  <capsuleGeometry args={[0.0085, 0.035, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Ring finger */}
                <mesh position={[-0.007, -0.052, 0.042]} rotation={[1.2, 0.08, 0.02]} castShadow>
                  <capsuleGeometry args={[0.0085, 0.035, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
                {/* Pinky finger */}
                <mesh position={[-0.022, -0.045, 0.038]} rotation={[1.1, 0.25, 0.1]} castShadow>
                  <capsuleGeometry args={[0.008, 0.03, 4, 8]} />
                  <meshStandardMaterial color={skin} />
                </mesh>
 
                {/* Bouquet of Flowers (Child of Hand Group, offset and held by handle!) */}
                <group position={[0, -0.06, 0.06]} rotation={[0.5, 0, 0.1]}>
                  {/* Double-Layered Wrapping Paper */}
                  {/* Outer wrapping (frosted pink paper) */}
                  <mesh position={[0, -0.06, 0]} rotation={[0.4, 0, -0.2]} castShadow>
                    <coneGeometry args={[0.18, 0.36, 16, 1, true]} />
                    <meshStandardMaterial color="#ffc2eb" side={THREE.DoubleSide} roughness={0.4} transparent opacity={0.9} />
                  </mesh>
                  {/* Inner wrapping (tissue paper collar) */}
                  <mesh position={[0, -0.03, 0.01]} rotation={[0.35, 0, -0.15]} castShadow>
                    <coneGeometry args={[0.16, 0.32, 16, 1, true]} />
                    <meshStandardMaterial color="#ffffff" side={THREE.DoubleSide} roughness={0.8} />
                  </mesh>
                  
                  {/* Ribbon Bow on wrap */}
                  <group position={[0, -0.06, 0.08]} rotation={[0.2, 0, 0]}>
                    <mesh castShadow>
                      <sphereGeometry args={[0.02, 8, 8]} />
                      <meshStandardMaterial color="#ff5ca8" roughness={0.4} />
                    </mesh>
                    <mesh position={[-0.04, 0.01, 0]} rotation={[0, 0, -0.2]}>
                      <torusGeometry args={[0.035, 0.012, 6, 12]} />
                      <meshStandardMaterial color="#ff5ca8" roughness={0.4} />
                    </mesh>
                    <mesh position={[0.04, 0.01, 0]} rotation={[0, 0, 0.2]}>
                      <torusGeometry args={[0.035, 0.012, 6, 12]} />
                      <meshStandardMaterial color="#ff5ca8" roughness={0.4} />
                    </mesh>
                    {/* Ribbon Tails */}
                    <mesh position={[-0.02, -0.08, -0.01]} rotation={[0, 0, 0.3]} castShadow>
                      <boxGeometry args={[0.016, 0.14, 0.005]} />
                      <meshStandardMaterial color="#ff5ca8" roughness={0.4} />
                    </mesh>
                    <mesh position={[0.02, -0.08, -0.01]} rotation={[0, 0, -0.3]} castShadow>
                      <boxGeometry args={[0.016, 0.14, 0.005]} />
                      <meshStandardMaterial color="#ff5ca8" roughness={0.4} />
                    </mesh>
                  </group>

                  {/* Flower Stems */}
                  {[-0.04, -0.01, 0.02, 0.04].map((x, i) => (
                    <mesh key={`stem-${i}`} position={[x / 2, -0.1, 0]} rotation={[0.15, 0, x * 3]}>
                      <cylinderGeometry args={[0.008, 0.008, 0.2, 8]} />
                      <meshStandardMaterial color="#2d5a27" />
                    </mesh>
                  ))}

                  {/* Detailed Organic Leaves (flattened spheres) */}
                  {Array.from({ length: 8 }).map((_, i) => {
                    const a = (i / 8) * Math.PI * 2;
                    return (
                      <mesh
                        key={`leaf-${i}`}
                        position={[Math.cos(a) * 0.1, 0.08, Math.sin(a) * 0.1]}
                        rotation={[0.5, a, 0.2]}
                        scale={[1.5, 0.3, 0.7]}
                        castShadow
                      >
                        <sphereGeometry args={[0.055, 8, 8]} />
                        <meshStandardMaterial color={i % 2 ? "#2d5a27" : "#4d964d"} roughness={0.8} />
                      </mesh>
                    );
                  })}

                  {/* Detailed Roses bunched together */}
                  {[
                    ["#ff5ca8", [0, 0.12, 0], [0, 0, 0]],
                    ["#ffd166", [0.06, 0.13, 0.03], [0.1, 0.2, 0.1]],
                    ["#ffffff", [-0.06, 0.11, -0.03], [-0.1, -0.2, -0.1]],
                    ["#9ec5ff", [0.02, 0.16, 0.05], [0.2, 0.1, 0.2]],
                    ["#ff7eb6", [-0.03, 0.14, 0.04], [-0.2, 0.3, -0.2]],
                    ["#c8a2ff", [0.04, 0.1, -0.05], [0.3, -0.1, 0.3]],
                  ].map(([color, pos, rot], i) => (
                    <Rose
                      key={`rose-${i}`}
                      color={color as string}
                      position={pos as [number, number, number]}
                      rotation={rot as [number, number, number]}
                    />
                  ))}
                  <Sparkles count={12} scale={[0.3, 0.3, 0.3]} size={2.5} speed={0.6} color="#ffd166" />
                </group>
              </group>
            </group>
          </group>
        </group>

        {/* Neck */}
        <mesh position={[0, 1.36, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.08, 10]} />
          <meshStandardMaterial color={skin} />
        </mesh>

        {/* Head and Face (Ref for bobbing) */}
        <group ref={headRef} position={[0, 1.55, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.18, 28, 28]} />
            <meshStandardMaterial color={skin} roughness={0.6} />
          </mesh>
          
          {/* Ears */}
          <mesh position={[-0.18, 0, 0]} castShadow>
            <sphereGeometry args={[0.038, 10, 10]} />
            <meshStandardMaterial color={skin} />
          </mesh>
          <mesh position={[0.18, 0, 0]} castShadow>
            <sphereGeometry args={[0.038, 10, 10]} />
            <meshStandardMaterial color={skin} />
          </mesh>

          {/* Hair (messy anime protagonist cap) */}
          <mesh position={[0, 0.08, -0.01]} scale={[1.08, 0.72, 1.08]} castShadow>
            <sphereGeometry args={[0.18, 18, 18]} />
            <meshStandardMaterial color={hair} roughness={0.7} />
          </mesh>
          
          {/* Angel Halo Highlight */}
          <mesh position={[0, 0.17, 0.05]} rotation={[0.3, 0, 0]}>
            <torusGeometry args={[0.13, 0.006, 8, 20]} />
            <meshStandardMaterial color="#fff" transparent opacity={0.6} />
          </mesh>

          {/* Hair tuft on top */}
          <mesh position={[0.06, 0.23, 0.05]} rotation={[0.4, 0, 0.3]}>
            <coneGeometry args={[0.05, 0.12, 8]} />
            <meshStandardMaterial color={hair} />
          </mesh>
          {/* Top hair spikes */}
          {[-0.1, -0.03, 0.12].map((x, i) => (
            <mesh
              key={`boy-hair-tuft-${i}`}
              position={[x, 0.18 + i * 0.015, 0.08]}
              rotation={[0.5, 0, x < 0 ? -0.55 : 0.45]}
              castShadow
            >
              <coneGeometry args={[0.04, 0.13, 8]} />
              <meshStandardMaterial color={hair} />
            </mesh>
          ))}
          {/* Front anime spiky bangs */}
          {[-0.12, -0.06, 0, 0.06, 0.12].map((x, i) => (
            <mesh
              key={`boy-hair-front-${i}`}
              position={[x, 0.16 + Math.sin(i) * 0.02, 0.12]}
              rotation={[0.4, 0, x * -1.3]}
              castShadow
            >
              <coneGeometry args={[0.045, 0.15, 8]} />
              <meshStandardMaterial color={hair} />
            </mesh>
          ))}
          {/* Back/side spikes */}
          {[-0.15, 0.15].map((x, i) => (
            <mesh
              key={`boy-hair-side-${i}`}
              position={[x, 0.07, -0.08]}
              rotation={[-0.3, 0, x * -1]}
              castShadow
            >
              <coneGeometry args={[0.05, 0.16, 8]} />
              <meshStandardMaterial color={hair} />
            </mesh>
          ))}
          <mesh position={[-0.16, 0.03, 0.02]} rotation={[0, 0, 0.45]} castShadow>
            <capsuleGeometry args={[0.035, 0.12, 8, 10]} />
            <meshStandardMaterial color={hair} />
          </mesh>
          <mesh position={[0.16, 0.03, 0.02]} rotation={[0, 0, -0.45]} castShadow>
            <capsuleGeometry args={[0.035, 0.12, 8, 10]} />
            <meshStandardMaterial color={hair} />
          </mesh>

          {/* Brows */}
          <mesh position={[-0.06, 0.05, 0.17]} rotation={[0, 0, -0.18]}>
            <boxGeometry args={[0.06, 0.008, 0.006]} />
            <meshStandardMaterial color={hair} />
          </mesh>
          <mesh position={[0.06, 0.05, 0.17]} rotation={[0, 0, 0.18]}>
            <boxGeometry args={[0.06, 0.008, 0.006]} />
            <meshStandardMaterial color={hair} />
          </mesh>

          {/* Eyes (Ref for blinking) */}
          <group ref={eyeGroupRef} position={[0, 0.01, 0.165]}>
            <mesh position={[-0.06, 0, 0]}>
              <sphereGeometry args={[0.025, 12, 12]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.1} />
            </mesh>
            <mesh position={[0.06, 0, 0]}>
              <sphereGeometry args={[0.025, 12, 12]} />
              <meshStandardMaterial color="#1a1a1a" roughness={0.1} />
            </mesh>
            <mesh position={[-0.052, 0.008, 0.017]}>
              <sphereGeometry args={[0.008, 8, 8]} />
              <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[0.068, 0.008, 0.017]}>
              <sphereGeometry args={[0.008, 8, 8]} />
              <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.6} />
            </mesh>
          </group>

          {/* Nose */}
          <mesh position={[0, -0.025, 0.175]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.016, 0.025, 8]} />
            <meshStandardMaterial color="#e8a98d" />
          </mesh>

          {/* Cheeks */}
          <mesh position={[-0.09, -0.04, 0.16]}>
            <sphereGeometry args={[0.02, 10, 10]} />
            <meshStandardMaterial color="#ff9ec7" transparent opacity={0.7} />
          </mesh>
          <mesh position={[0.09, -0.04, 0.16]}>
            <sphereGeometry args={[0.02, 10, 10]} />
            <meshStandardMaterial color="#ff9ec7" transparent opacity={0.7} />
          </mesh>

          {/* Big smile */}
          <mesh position={[0, -0.07, 0.165]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.03, 0.006, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#aa3355" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Cat({ position = [0, 0, 0] as [number, number, number], rotation = 0 }) {
  const fur = "#fff5e6";
  const ear = "#ffb6d5";
  const tailRef = useRef<THREE.Mesh>(null);
  useFrame((s) => {
    if (tailRef.current) {
      tailRef.current.rotation.z = -0.6 + Math.sin(s.clock.elapsedTime * 2) * 0.25;
    }
  });
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {/* 4 Cute Legs */}
      {/* Front Left Leg */}
      <mesh position={[-0.11, 0.08, 0.16]} castShadow>
        <capsuleGeometry args={[0.045, 0.08, 6, 8]} />
        <meshStandardMaterial color={fur} roughness={0.5} />
      </mesh>
      {/* Front Right Leg */}
      <mesh position={[0.11, 0.08, 0.16]} castShadow>
        <capsuleGeometry args={[0.045, 0.08, 6, 8]} />
        <meshStandardMaterial color={fur} roughness={0.5} />
      </mesh>
      {/* Back Left Leg */}
      <mesh position={[-0.11, 0.08, -0.16]} castShadow>
        <capsuleGeometry args={[0.045, 0.08, 6, 8]} />
        <meshStandardMaterial color={fur} roughness={0.5} />
      </mesh>
      {/* Back Right Leg */}
      <mesh position={[0.11, 0.08, -0.16]} castShadow>
        <capsuleGeometry args={[0.045, 0.08, 6, 8]} />
        <meshStandardMaterial color={fur} roughness={0.5} />
      </mesh>

      {/* Body — loaf */}
      <mesh position={[0, 0.22, 0]} scale={[1, 0.7, 1.4]} castShadow>
        <sphereGeometry args={[0.25, 20, 20]} />
        <meshStandardMaterial color={fur} roughness={0.5} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.37, 0.32]} castShadow>
        <sphereGeometry args={[0.2, 22, 22]} />
        <meshStandardMaterial color={fur} roughness={0.5} />
      </mesh>
      {/* Ears */}
      <mesh position={[-0.12, 0.54, 0.3]} rotation={[0, 0, -0.2]} castShadow>
        <coneGeometry args={[0.07, 0.14, 12]} />
        <meshStandardMaterial color={fur} />
      </mesh>
      <mesh position={[0.12, 0.54, 0.3]} rotation={[0, 0, 0.2]} castShadow>
        <coneGeometry args={[0.07, 0.14, 12]} />
        <meshStandardMaterial color={fur} />
      </mesh>
      <mesh position={[-0.12, 0.53, 0.32]} rotation={[0, 0, -0.2]}>
        <coneGeometry args={[0.04, 0.09, 12]} />
        <meshStandardMaterial color={ear} />
      </mesh>
      <mesh position={[0.12, 0.53, 0.32]} rotation={[0, 0, 0.2]}>
        <coneGeometry args={[0.04, 0.09, 12]} />
        <meshStandardMaterial color={ear} />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.07, 0.38, 0.49]}>
        <sphereGeometry args={[0.025, 10, 10]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
      <mesh position={[0.07, 0.38, 0.49]}>
        <sphereGeometry args={[0.025, 10, 10]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
      {/* Nose */}
      <mesh position={[0, 0.32, 0.51]}>
        <coneGeometry args={[0.018, 0.025, 6]} />
        <meshStandardMaterial color={ear} />
      </mesh>
      {/* Cheeks */}
      <mesh position={[-0.1, 0.31, 0.48]}>
        <sphereGeometry args={[0.018, 8, 8]} />
        <meshStandardMaterial color={ear} />
      </mesh>
      <mesh position={[0.1, 0.31, 0.48]}>
        <sphereGeometry args={[0.018, 8, 8]} />
        <meshStandardMaterial color={ear} />
      </mesh>
      {/* Premium Bow on head */}
      <group position={[0.12, 0.59, 0.28]} rotation={[-0.2, 0.3, 0.2]}>
        <GiftBow scale={0.35} color="#ff5ca8" />
      </group>
      {/* Tail (animated) */}
      <mesh ref={tailRef} position={[0, 0.29, -0.3]} rotation={[0, 0, -0.6]} castShadow>
        <capsuleGeometry args={[0.04, 0.4, 8, 12]} />
        <meshStandardMaterial color={fur} />
      </mesh>
    </group>
  );
}

function Painting({
  position,
  rotationY = 0,
  hue = "#ff7eb6",
  scene = "heart",
  onClick,
}: {
  position: [number, number, number];
  rotationY?: number;
  hue?: string;
  scene?: "heart" | "stars" | "cake";
  onClick?: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (onClick) {
      document.body.style.cursor = hovered ? "pointer" : "auto";
      return () => {
        document.body.style.cursor = "auto";
      };
    }
  }, [hovered, onClick]);

  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        if (onClick) {
          e.stopPropagation();
          onClick();
        }
      }}
      onPointerOver={(e) => {
        if (onClick) {
          e.stopPropagation();
          setHovered(true);
        }
      }}
      onPointerOut={(e) => {
        if (onClick) {
          e.stopPropagation();
          setHovered(false);
        }
      }}
      scale={onClick && hovered ? 1.05 : 1}
    >
      {/* Frame */}
      <mesh castShadow>
        <boxGeometry args={[0.95, 0.75, 0.05]} />
        <meshStandardMaterial color="#fff" />
      </mesh>
      {/* Inner */}
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[0.82, 0.62]} />
        <meshStandardMaterial color={scene === "stars" ? "#0f1123" : hue} />
      </mesh>
      {scene === "heart" && (
        <group position={[0, 0, 0.04]}>
          <mesh position={[-0.06, 0.04, 0]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshStandardMaterial color="#fff" />
          </mesh>
          <mesh position={[0.06, 0.04, 0]}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshStandardMaterial color="#fff" />
          </mesh>
          <mesh position={[0, -0.08, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.16, 0.16, 0.01]} />
            <meshStandardMaterial color="#fff" />
          </mesh>
        </group>
      )}
      {scene === "stars" && (
        <group position={[0, 0, 0.04]}>
          {/* Glowing Golden Crescent Moon */}
          <group position={[-0.2, 0.12, 0.005]}>
            <mesh castShadow>
              <sphereGeometry args={[0.12, 24, 24]} />
              <meshStandardMaterial color="#ffd166" emissive="#ffd166" emissiveIntensity={0.3} roughness={0.2} />
            </mesh>
            {/* Dark mask to cut crescent shape */}
            <mesh position={[0.05, 0.03, 0.005]}>
              <sphereGeometry args={[0.11, 24, 24]} />
              <meshStandardMaterial color="#0f1123" roughness={0.8} />
            </mesh>
          </group>

          {/* 8-pointed Golden Stars */}
          {/* Large Star */}
          <group position={[0.16, 0.12, 0.005]} scale={1.0}>
            <mesh rotation={[0, 0, 0]}>
              <boxGeometry args={[0.07, 0.07, 0.015]} />
              <meshStandardMaterial color="#ffd166" emissive="#ffd166" emissiveIntensity={0.5} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.07, 0.07, 0.015]} />
              <meshStandardMaterial color="#ffd166" emissive="#ffd166" emissiveIntensity={0.5} />
            </mesh>
          </group>

          {/* Medium Star */}
          <group position={[0.0, -0.08, 0.005]} scale={0.75}>
            <mesh rotation={[0, 0, 0.2]}>
              <boxGeometry args={[0.07, 0.07, 0.015]} />
              <meshStandardMaterial color="#ffe596" emissive="#ffe596" emissiveIntensity={0.4} />
            </mesh>
            <mesh rotation={[0, 0, 0.2 + Math.PI / 4]}>
              <boxGeometry args={[0.07, 0.07, 0.015]} />
              <meshStandardMaterial color="#ffe596" emissive="#ffe596" emissiveIntensity={0.4} />
            </mesh>
          </group>

          {/* Small Star 1 */}
          <group position={[0.22, -0.14, 0.005]} scale={0.5}>
            <mesh rotation={[0, 0, -0.1]}>
              <boxGeometry args={[0.07, 0.07, 0.015]} />
              <meshStandardMaterial color="#ffd166" emissive="#ffd166" emissiveIntensity={0.5} />
            </mesh>
            <mesh rotation={[0, 0, -0.1 + Math.PI / 4]}>
              <boxGeometry args={[0.07, 0.07, 0.015]} />
              <meshStandardMaterial color="#ffd166" emissive="#ffd166" emissiveIntensity={0.5} />
            </mesh>
          </group>

          {/* Small Star 2 */}
          <group position={[-0.22, -0.12, 0.005]} scale={0.55}>
            <mesh rotation={[0, 0, 0.5]}>
              <boxGeometry args={[0.07, 0.07, 0.015]} />
              <meshStandardMaterial color="#ffd166" emissive="#ffd166" emissiveIntensity={0.5} />
            </mesh>
            <mesh rotation={[0, 0, 0.5 + Math.PI / 4]}>
              <boxGeometry args={[0.07, 0.07, 0.015]} />
              <meshStandardMaterial color="#ffd166" emissive="#ffd166" emissiveIntensity={0.5} />
            </mesh>
          </group>

          {/* Tiny glowing stardust spheres */}
          {[
            [-0.08, 0.18, 0.005],
            [0.28, 0.04, 0.005],
            [0.1, -0.18, 0.005],
            [-0.08, -0.16, 0.005],
            [-0.26, 0.02, 0.005]
          ].map((pos, idx) => (
            <mesh key={`stardust-${idx}`} position={pos as [number, number, number]}>
              <sphereGeometry args={[0.012, 8, 8]} />
              <meshStandardMaterial color="#fff" emissive="#fff" emissiveIntensity={0.8} />
            </mesh>
          ))}
        </group>
      )}
      {scene === "cake" && (
        <group position={[0, -0.05, 0.04]}>
          <mesh>
            <cylinderGeometry args={[0.18, 0.18, 0.12, 20]} />
            <meshStandardMaterial color="#fff" />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.08, 6]} />
            <meshStandardMaterial color="#ff5ca8" />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <coneGeometry args={[0.02, 0.05, 8]} />
            <meshStandardMaterial
              color="#ffd166"
              emissive="#ff8c00"
              emissiveIntensity={1.5}
              toneMapped={false}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Garland({ y = 5.2, z = -4.85, count = 14 }: { y?: number; z?: number; count?: number }) {
  const colors = ["#ff5ca8", "#ffd166", "#9ec5ff", "#fff0a8", "#ff7eb6"];
  return (
    <group>
      {Array.from({ length: count }).map((_, i) => {
        const t = i / (count - 1);
        const x = (t - 0.5) * 9;
        const sag = -Math.sin(t * Math.PI) * 0.4;
        return (
          <group key={i} position={[x, y + sag, z]}>
            <mesh>
              <coneGeometry args={[0.08, 0.22, 4]} />
              <meshStandardMaterial color={colors[i % colors.length]} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}
      {/* String */}
      <mesh position={[0, y - 0.05, z + 0.01]}>
        <boxGeometry args={[9, 0.01, 0.01]} />
        <meshStandardMaterial color="#888" />
      </mesh>
    </group>
  );
}

function Bookshelf({ position }: { position: [number, number, number] }) {
  const colors = ["#ff5ca8", "#9ec5ff", "#ffd166", "#fff", "#ff7eb6", "#c8a2ff"];
  return (
    <group position={position}>
      {/* Shelf body */}
      <mesh castShadow>
        <boxGeometry args={[1.6, 0.08, 0.3]} />
        <meshStandardMaterial color="#fff" />
      </mesh>
      {/* Books */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[(i - 3.5) * 0.18, 0.18, 0]} castShadow>
          <boxGeometry args={[0.14, 0.28 + (i % 3) * 0.04, 0.22]} />
          <meshStandardMaterial color={colors[i % colors.length]} />
        </mesh>
      ))}
      {/* Plant pot on shelf */}
      <group position={[0.6, 0.1, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.08, 0.06, 0.12, 16]} />
          <meshStandardMaterial color="#d63384" />
        </mesh>
        <mesh position={[0, 0.18, 0]} castShadow>
          <sphereGeometry args={[0.13, 16, 16]} />
          <meshStandardMaterial color="#5fbf6a" />
        </mesh>
      </group>
      {/* Teddy on shelf */}
      <group position={[-0.55, 0.16, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.1, 16, 16]} />
          <meshStandardMaterial color="#c89060" />
        </mesh>
        <mesh position={[0, 0.13, 0]} castShadow>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#c89060" />
        </mesh>
        <mesh position={[-0.06, 0.2, 0]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color="#c89060" />
        </mesh>
        <mesh position={[0.06, 0.2, 0]}>
          <sphereGeometry args={[0.03, 8, 8]} />
          <meshStandardMaterial color="#c89060" />
        </mesh>
      </group>
    </group>
  );
}

function Plant({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Pot */}
      <mesh castShadow>
        <cylinderGeometry args={[0.22, 0.16, 0.32, 18]} />
        <meshStandardMaterial color="#ff7eb6" />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.21, 0.21, 0.02, 18]} />
        <meshStandardMaterial color="#3a2418" />
      </mesh>
      {/* Leaves */}
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.1, 0.4 + (i % 2) * 0.1, Math.sin(a) * 0.1]}
            rotation={[0.3, a, 0]}
            castShadow
          >
            <sphereGeometry args={[0.18, 14, 14]} />
            <meshStandardMaterial color={i % 2 ? "#5fbf6a" : "#7fd87a"} />
          </mesh>
        );
      })}
      {/* Flower */}
      <mesh position={[0, 0.7, 0]}>
        <sphereGeometry args={[0.06, 12, 12]} />
        <meshStandardMaterial color="#ff5ca8" emissive="#ff5ca8" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
}

function Polaroid({
  index,
  url,
  tint,
  position,
  rotation,
  onOpen,
}: {
  index: number;
  url: string;
  tint: string;
  position: [number, number, number];
  rotation: [number, number, number];
  onOpen: (index: number) => void;
}) {
  const { gl } = useThree();
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  useEffect(() => {
    if (!url) return;
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (loadedTexture) => {
        loadedTexture.colorSpace = THREE.SRGBColorSpace;
        loadedTexture.minFilter = THREE.LinearMipmapLinearFilter;
        loadedTexture.magFilter = THREE.LinearFilter;
        const maxAnisotropy = gl.capabilities.getMaxAnisotropy();
        loadedTexture.anisotropy = Math.min(maxAnisotropy, 16);
        loadedTexture.generateMipmaps = true;
        loadedTexture.needsUpdate = true;
        setTexture(loadedTexture);
      },
      undefined,
      (error) => {
        console.warn("Failed to load polaroid image:", url, error);
      }
    );
  }, [url, gl]);

  return (
    <group
      position={position}
      rotation={rotation}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(index);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
      scale={hovered ? 1.1 : 1}
    >
      <mesh castShadow>
        <boxGeometry args={[0.26, 0.32, 0.02]} />
        <meshStandardMaterial color={hovered ? "#fff5b0" : "#fff"} />
      </mesh>
      <mesh position={[0, 0.03, 0.012]}>
        <planeGeometry args={[0.22, 0.22]} />
        {texture ? (
          <meshBasicMaterial map={texture} toneMapped={false} />
        ) : (
          <meshStandardMaterial color={tint} />
        )}
      </mesh>
      {/* Tape */}
      <mesh position={[0, 0.16, 0.013]} rotation={[0, 0, 0.4]}>
        <planeGeometry args={[0.08, 0.03]} />
        <meshStandardMaterial color="#fff5b0" transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function PolaroidWall({
  position,
  rotationY = 0,
  onOpenPolaroid,
}: {
  position: [number, number, number];
  rotationY?: number;
  onOpenPolaroid: (index: number) => void;
}) {
  const tints = ["#ffd1e0", "#9ec5ff", "#fff0a8", "#ffb6d5", "#c8a2ff", "#b5e5cf"];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {POLAROID_IMAGES.map((url, i) => {
        const halfLength = (POLAROID_IMAGES.length - 1) / 2;
        const x = (i - halfLength) * 0.28;
        const y = Math.sin(i) * 0.08;
        const r = (i - halfLength) * 0.05;
        return (
          <Polaroid
            key={i}
            index={i}
            url={url}
            tint={tints[i % tints.length]}
            position={[x, y, 0]}
            rotation={[0, 0, r]}
            onOpen={onOpenPolaroid}
          />
        );
      })}
    </group>
  );
}

function ConfettiFloor() {
  const items = Array.from({ length: 60 });
  const colors = ["#ff5ca8", "#ffd166", "#9ec5ff", "#fff0a8", "#ff7eb6", "#c8a2ff"];
  return (
    <group>
      {items.map((_, i) => {
        const x = (Math.random() - 0.5) * 8;
        const z = (Math.random() - 0.5) * 8;
        const r = Math.random() * Math.PI;
        return (
          <mesh key={i} position={[x, 0.03, z]} rotation={[-Math.PI / 2, 0, r]}>
            <planeGeometry args={[0.08, 0.04]} />
            <meshStandardMaterial color={colors[i % colors.length]} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
}

interface Particle {
  id: number;
  position: [number, number, number];
  velocity: [number, number, number];
  color: string;
  rotationSpeed: [number, number, number];
  size: [number, number, number];
}

function ConfettiBurst({ position }: { position: [number, number, number] }) {
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    const colors = ["#ff5ca8", "#ffd166", "#9ec5ff", "#fff0a8", "#ff7eb6", "#c8a2ff"];
    const temp: Particle[] = Array.from({ length: 45 }).map((_, i) => ({
      id: i,
      position: [...position],
      velocity: [
        (Math.random() - 0.5) * 2.0,
        Math.random() * 2.5 + 1.2,
        (Math.random() - 0.5) * 2.0,
      ],
      color: colors[Math.floor(Math.random() * colors.length)],
      rotationSpeed: [Math.random() * 12, Math.random() * 12, Math.random() * 12],
      size: [0.05 + Math.random() * 0.05, 0.025 + Math.random() * 0.025, 0.01],
    }));
    setParticles(temp);

    // Auto cleanup after 2.5 seconds
    const timer = setTimeout(() => setParticles([]), 2500);
    return () => clearTimeout(timer);
  }, [position]);

  return (
    <group>
      {particles.map((p) => (
        <ConfettiParticle key={p.id} particle={p} />
      ))}
    </group>
  );
}

function ConfettiParticle({ particle }: { particle: Particle }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const pos = useRef<[number, number, number]>([...particle.position]);
  const vel = useRef<[number, number, number]>([...particle.velocity]);

  useFrame((state, delta) => {
    if (meshRef.current) {
      // Apply gravity
      vel.current[1] -= 5.0 * delta;
      
      // Update position
      pos.current[0] += vel.current[0] * delta;
      pos.current[1] += vel.current[1] * delta;
      pos.current[2] += vel.current[2] * delta;

      // Keep above floor
      if (pos.current[1] < 0.02) {
        pos.current[1] = 0.02;
        vel.current[0] *= 0.8;
        vel.current[2] *= 0.8;
        vel.current[1] = 0; // stop falling
      }

      meshRef.current.position.set(...pos.current);
      
      // Rotate
      meshRef.current.rotation.x += particle.rotationSpeed[0] * delta;
      meshRef.current.rotation.y += particle.rotationSpeed[1] * delta;
      meshRef.current.rotation.z += particle.rotationSpeed[2] * delta;
    }
  });

  return (
    <mesh ref={meshRef} position={particle.position} castShadow>
      <planeGeometry args={[particle.size[0], particle.size[1]]} />
      <meshStandardMaterial color={particle.color} side={THREE.DoubleSide} roughness={0.5} />
    </mesh>
  );
}

function StarString() {
  // Hanging stars from ceiling
  return (
    <group>
      {Array.from({ length: 6 }).map((_, i) => {
        const x = (i - 2.5) * 1.4;
        const y = 4.4 - (i % 2) * 0.4;
        return (
          <Float key={i} speed={1.2} floatIntensity={0.4}>
            <group position={[x, y, 2]}>
              <mesh position={[0, 0.6, 0]}>
                <cylinderGeometry args={[0.003, 0.003, 1.2, 6]} />
                <meshStandardMaterial color="#aaa" />
              </mesh>
              <mesh castShadow>
                <icosahedronGeometry args={[0.12, 0]} />
                <meshStandardMaterial
                  color={i % 2 ? "#ffd166" : "#ff9ec7"}
                  emissive={i % 2 ? "#ffae00" : "#ff5ca8"}
                  emissiveIntensity={0.5}
                />
              </mesh>
            </group>
          </Float>
        );
      })}
    </group>
  );
}

function Lamp({
  darkMode,
  onToggle,
}: {
  darkMode: boolean;
  onToggle: () => void;
}) {
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hovered]);

  return (
    <group
      position={[3, 0, -1]}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
    >
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.25, 0.3, 0.1, 16]} />
        <meshStandardMaterial color="#f5b8d0" />
      </mesh>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.8, 8]} />
        <meshStandardMaterial color="#bbb" />
      </mesh>
      <mesh position={[0, 1.95, 0]} castShadow>
        <coneGeometry args={[0.35, 0.5, 24, 1, true]} />
        <meshStandardMaterial
          color={darkMode ? "#ffccd8" : "#ffe9ef"}
          side={THREE.DoubleSide}
          emissive={darkMode ? "#ff6b8b" : "#ffd1e0"}
          emissiveIntensity={darkMode ? 1.8 : 0.4}
        />
      </mesh>
      <pointLight position={[0, 1.7, 0]} intensity={darkMode ? 2.0 : 0.8} distance={6} color="#ffa6c9" />
    </group>
  );
}

function Scene({
  onOpenGift,
  onOpenPolaroid,
  onOpenStarWish,
  darkMode,
  candlesLit,
  wardrobeOpen,
  confettiBursts,
  onToggleLamp,
  onToggleCandles,
  onToggleWardrobe,
  onTriggerConfetti,
}: {
  onOpenGift: (index: number) => void;
  onOpenPolaroid: (index: number) => void;
  onOpenStarWish: () => void;
  darkMode: boolean;
  candlesLit: boolean;
  wardrobeOpen: boolean;
  confettiBursts: { id: number; position: [number, number, number] }[];
  onToggleLamp: () => void;
  onToggleCandles: () => void;
  onToggleWardrobe: () => void;
  onTriggerConfetti: (position: [number, number, number]) => void;
}) {
  return (
    <>
      <ambientLight intensity={darkMode ? 0.15 : 0.6} />
      <directionalLight
        position={[5, 8, 5]}
        intensity={darkMode ? 0.12 : 0.8}
        color={darkMode ? "#7e82b8" : "#ffffff"}
        castShadow
        shadow-mapSize={[2048, 2048]}
      />
      <hemisphereLight
        args={darkMode ? ["#0a0b1c", "#18142b", 0.35] : ["#ffd1e0", "#f5b8d0", 0.5]}
      />

      <Walls darkMode={darkMode} />
      <Rug />
      <Bed />
      <Wardrobe
        isOpen={wardrobeOpen}
        onToggle={onToggleWardrobe}
        onOpenGift={onOpenGift}
        onTriggerConfetti={onTriggerConfetti}
      />
      <Lamp darkMode={darkMode} onToggle={onToggleLamp} />
      <Table />
      <Cake candlesLit={candlesLit} onToggleCandles={onToggleCandles} />
      <Banner />
      <Garland y={5.2} z={-4.85} />
      <StarString />
      <ConfettiFloor />

      {/* R3F Confetti Bursts */}
      {confettiBursts.map((burst) => (
        <ConfettiBurst key={burst.id} position={burst.position} />
      ))}

      {/* Wall art on back wall */}
      <Painting position={[-2.2, 3.4, -4.92]} hue="#ff7eb6" scene="heart" />
      <Painting position={[2.2, 3.2, -4.92]} hue="#9ec5ff" scene="cake" />
      {/* Polaroid wall on side wall */}
      <PolaroidWall position={[-4.9, 2.2, 2]} rotationY={Math.PI / 2} onOpenPolaroid={onOpenPolaroid} />
      <Painting
        position={[-4.9, 3.6, 3.2]}
        rotationY={Math.PI / 2}
        hue="#fff0a8"
        scene="stars"
        onClick={onOpenStarWish}
      />

      {/* Bookshelf above bed (on back wall) */}
      <Bookshelf position={[3, 2.4, -4.7]} />

      {/* Plants in corners */}
      <Plant position={[4.4, 0, 4.2]} />
      <Plant position={[-3.5, 0, 4.4]} />

      {/* Characters */}
      <Girl position={[-1.2, 0, 1.2]} rotation={Math.PI / 4} />
      <Boy
        position={[-5.7, 0, -1.5]}
        rotation={Math.PI / 2}
        onOpenGift={(index) => {
          onOpenGift(index);
          onTriggerConfetti([-5.4, 1.0, -1.2]);
        }}
      />
      <Cat position={[0.7, 0, 1.3]} rotation={-Math.PI / 3} />

      <GiftBox
        position={[-1.8, 0.3, 2.2]}
        color="#ff7eb6"
        ribbon="#fff"
        index={0}
        onOpen={(idx) => {
          onOpenGift(idx);
          onTriggerConfetti([-1.8, 0.5, 2.2]);
        }}
      />
      <GiftBox
        position={[1.5, 0.3, 1.8]}
        color="#9ec5ff"
        ribbon="#ff5ca8"
        index={1}
        onOpen={(idx) => {
          onOpenGift(idx);
          onTriggerConfetti([1.5, 0.5, 1.8]);
        }}
      />
      <GiftBox
        position={[-2, 0.3, -0.5]}
        color="#fff0a8"
        ribbon="#ff5ca8"
        index={2}
        onOpen={(idx) => {
          onOpenGift(idx);
          onTriggerConfetti([-2, 0.5, -0.5]);
        }}
      />
      <GiftBox
        position={[2.2, 0.3, 0.8]}
        color="#c8a2ff"
        ribbon="#fff"
        index={3}
        onOpen={(idx) => {
          onOpenGift(idx);
          onTriggerConfetti([2.2, 0.5, 0.8]);
        }}
      />

      <Balloon position={[-2.5, 3, 1]} color="#ff5ca8" onPop={onTriggerConfetti} />
      <Balloon position={[2.8, 3.2, 1.2]} color="#ffd166" onPop={onTriggerConfetti} />
      <Balloon position={[1.5, 3.6, -1]} color="#9ec5ff" onPop={onTriggerConfetti} />
      <Balloon position={[-1, 3.4, -2]} color="#ff7eb6" onPop={onTriggerConfetti} />
      <Balloon position={[-3, 3.8, -3]} color="#c8a2ff" onPop={onTriggerConfetti} />
      <Balloon position={[3.6, 3.5, 2.5]} color="#fff0a8" onPop={onTriggerConfetti} />

      <Sparkles
        count={darkMode ? 180 : 120}
        scale={[9, 5, 9]}
        position={[0, 2.2, 0]}
        size={3}
        speed={darkMode ? 0.6 : 0.4}
        color={darkMode ? "#ffccd8" : "#ff9ec7"}
      />

      <ContactShadows position={[0, 0.02, 0]} opacity={0.4} scale={15} blur={2} />
    </>
  );
}

export default function BirthdayRoom({ name }: { name: string }) {
  const [exploded, setExploded] = useState(false);
  const [selectedGift, setSelectedGift] = useState<number | null>(null);
  const [selectedPolaroid, setSelectedPolaroid] = useState<number | null>(null);
  const [showStarWish, setShowStarWish] = useState(false);
  const [isLandscape, setIsLandscape] = useState(false);

  useEffect(() => {
    if (selectedPolaroid !== null) {
      const img = new Image();
      img.src = POLAROID_IMAGES[selectedPolaroid];
      img.onload = () => {
        setIsLandscape(img.naturalWidth > img.naturalHeight);
      };
    } else {
      setIsLandscape(false);
    }
  }, [selectedPolaroid]);

  // Premium Interactive States
  const [darkMode, setDarkMode] = useState(false);
  const [candlesLit, setCandlesLit] = useState(true);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [confettiBursts, setConfettiBursts] = useState<{ id: number; position: [number, number, number] }[]>([]);

  const triggerConfetti = (position: [number, number, number]) => {
    setConfettiBursts((prev) => [...prev, { id: Date.now(), position }]);
  };

  // Happy Birthday Music State and logic
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userInteractedRef = useRef(false);
  const explicitlyPausedRef = useRef(false);

  useEffect(() => {
    const audio = new Audio("/happy-birthday.mp3");
    audio.loop = true;
    audio.volume = 0.4;
    audioRef.current = audio;

    const handleFirstInteraction = () => {
      if (userInteractedRef.current || explicitlyPausedRef.current) return;
      userInteractedRef.current = true;
      audio.play().then(() => {
        setIsPlaying(true);
      }).catch((err) => {
        console.warn("First interaction autoplay prevented:", err);
      });
      cleanupListeners();
    };

    const cleanupListeners = () => {
      window.removeEventListener("click", handleFirstInteraction);
      window.removeEventListener("touchstart", handleFirstInteraction);
    };

    window.addEventListener("click", handleFirstInteraction);
    window.addEventListener("touchstart", handleFirstInteraction);

    return () => {
      cleanupListeners();
      audio.pause();
      audio.src = "";
    };
  }, []);

  const toggleMusic = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
      explicitlyPausedRef.current = true;
    } else {
      audioRef.current.play().then(() => {
        setIsPlaying(true);
        explicitlyPausedRef.current = false;
      }).catch((err) => {
        console.warn("Manual play failed:", err);
      });
    }
  };

  return (
    <div className="relative w-full h-screen transition-colors duration-1000" style={{ background: darkMode ? "#0c081c" : "#fff" }}>
      {/* Vinyl Music Player */}
      <div className="absolute top-4 right-4 z-30 flex flex-col items-end gap-1.5 pointer-events-auto">
        <div className="relative w-20 h-20 flex items-center justify-center">
          {/* Vinyl Disk */}
          <div
            onClick={() => toggleMusic()}
            className={`w-16 h-16 rounded-full bg-gradient-to-r from-neutral-900 to-black border border-white/10 shadow-lg flex items-center justify-center relative cursor-pointer hover:scale-105 active:scale-95 transition-transform duration-300 ${
              isPlaying ? "animate-spin" : ""
            }`}
            style={{
              animationDuration: "4s",
              backgroundImage: "radial-gradient(circle, #333 10%, #1a1a1a 45%, #050505 70%, #000 100%)",
            }}
            title={isPlaying ? "Tạm dừng nhạc" : "Phát nhạc sinh nhật"}
          >
            {/* Vinyl concentric grooves */}
            <div className="absolute inset-1.5 rounded-full border border-white/5 pointer-events-none" />
            <div className="absolute inset-3 rounded-full border border-white/5 pointer-events-none" />
            <div className="absolute inset-4.5 rounded-full border border-white/5 pointer-events-none" />
            <div className="absolute inset-6 rounded-full border border-white/5 pointer-events-none" />
            
            {/* Center sticker */}
            <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-pink-400 to-rose-500 flex items-center justify-center shadow-md relative z-10">
              <div className="w-1.5 h-1.5 rounded-full bg-neutral-950" />
            </div>
          </div>

          {/* Tonearm (Needle) */}
          <svg
            className="absolute top-0 right-1 w-10 h-16 pointer-events-none transition-transform duration-700 ease-out origin-[28px_8px] z-20"
            style={{
              transform: isPlaying ? "rotate(0deg)" : "rotate(-30deg)"
            }}
            viewBox="0 0 40 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Base */}
            <circle cx="28" cy="8" r="5" fill="#4b5563" />
            <circle cx="28" cy="8" r="2.5" fill="#9ca3af" />
            {/* Arm pole */}
            <path
              d="M28 8 L24 32 L14 42"
              stroke="#d1d5db"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Headshell */}
            <rect x="9" y="39" width="8" height="5" rx="0.5" fill="#374151" transform="rotate(-15 13 41.5)" />
            <circle cx="10" cy="44" r="1" fill="#fbbf24" />
          </svg>
        </div>

        {/* Status Label */}
        <span className={`text-[10px] font-sans font-semibold px-2 py-0.5 rounded-full border shadow-sm select-none transition-all duration-300 ${
          darkMode 
            ? "bg-[#171030]/80 text-pink-300 border-pink-500/20" 
            : "bg-white/80 text-pink-600 border-pink-100"
        }`}>
          {isPlaying ? "Đang phát 🎵" : "Tắt nhạc 🔇"}
        </span>
      </div>
      <Canvas shadows camera={{ position: [6, 4, 6], fov: 50 }} dpr={[1, 2]}>
        <Suspense fallback={null}>
          <Scene
            onOpenGift={(idx) => {
              SoundEffects.playGiftOpen();
              setSelectedGift(idx);
            }}
            onOpenPolaroid={(idx) => {
              SoundEffects.playChime();
              setSelectedPolaroid(idx);
            }}
            onOpenStarWish={() => {
              SoundEffects.playChime();
              setShowStarWish(true);
            }}
            darkMode={darkMode}
            candlesLit={candlesLit}
            wardrobeOpen={wardrobeOpen}
            confettiBursts={confettiBursts}
            onToggleLamp={() => {
              SoundEffects.playSwitch();
              setDarkMode((v) => !v);
            }}
            onToggleCandles={() => {
              if (candlesLit) {
                SoundEffects.playBlow();
              } else {
                SoundEffects.playMatchStrike();
              }
              setCandlesLit((v) => !v);
            }}
            onToggleWardrobe={() => {
              SoundEffects.playWardrobe();
              setWardrobeOpen((v) => !v);
            }}
            onTriggerConfetti={triggerConfetti}
          />
          <OrbitControls
            enablePan={false}
            minDistance={4}
            maxDistance={12}
            maxPolarAngle={Math.PI / 2.1}
            target={[0, 1.5, 0]}
          />
        </Suspense>
      </Canvas>

      {/* Overlay UI */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-6 z-10">
        <div className="pointer-events-auto rounded-full bg-card/70 backdrop-blur px-6 py-3 shadow-lg border border-border transition-all duration-350">
          <h1
            className="text-2xl md:text-3xl font-serif tracking-wide"
            style={{ color: darkMode ? "#ff6b8b" : "#d63384" }}
          >
            Happy Birthday, {name}!
          </h1>
        </div>


        <div className="pointer-events-auto flex gap-3">
          <button
            onClick={() => {
              if (exploded) {
                SoundEffects.playPop();
              } else {
                SoundEffects.playChime();
              }
              setExploded((v) => !v);
            }}
            className="rounded-full px-5 py-2 text-sm font-medium shadow-lg transition hover:scale-105"
            style={{ background: darkMode ? "linear-gradient(135deg,#ff6b8b,#d63384)" : "linear-gradient(135deg,#ff7eb6,#ff5ca8)", color: "white" }}
          >
            {exploded ? "Hide note" : "Open gift card"}
          </button>
        </div>
      </div>

      {exploded && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-40"
          onClick={() => {
            SoundEffects.playPop();
            setExploded(false);
          }}
        >
          <div
            className="rounded-3xl bg-card p-8 max-w-md mx-4 shadow-2xl border-2 animate-scale-up"
            style={{ borderColor: "#ff7eb6" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-3xl font-serif mb-3" style={{ color: "#d63384" }}>
              For you, {name}
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              May your birthday be wrapped in love, sprinkled with laughter, and painted in every shade of pink. I hope this new chapter brings you countless reasons to smile, the courage to chase every dream, beautiful memories to treasure, and more happiness than you ever imagined. Wishing you the sweetest birthday and the most wonderful year ahead.
            </p>
            <p className="mt-4 text-sm italic" style={{ color: "#d63384" }}>
              — With love
            </p>
          </div>
        </div>
      )}

      {/* Polaroid View Modal */}
      {selectedPolaroid !== null && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50 transition-all duration-300"
          onClick={() => {
            SoundEffects.playPop();
            setSelectedPolaroid(null);
          }}
        >
          <div
            className={`bg-white p-4 pb-12 rounded-lg shadow-2xl w-full mx-4 border-8 border-white animate-scale-up transition-all duration-300 ${
              isLandscape ? "max-w-xl md:max-w-2xl" : "max-w-sm md:max-w-md"
            }`}
            style={{
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3), 0 10px 10px -5px rgba(0,0,0,0.2)",
              transform: "rotate(-2deg)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-full bg-slate-100 overflow-hidden rounded border border-slate-200 flex items-center justify-center">
              <img
                src={POLAROID_IMAGES[selectedPolaroid]}
                alt={POLAROID_LABELS[selectedPolaroid] || `Memory ${selectedPolaroid + 1}`}
                className="w-full h-auto max-h-[65vh] object-contain mx-auto"
              />
            </div>
            <div className="text-center mt-6">
              <p
                style={{
                  fontFamily: "'Lora', Georgia, serif",
                  fontStyle: "italic",
                  fontSize: "20px",
                  color: "#5a2a1a",
                }}
              >
                {POLAROID_LABELS[selectedPolaroid] || `Memory #${selectedPolaroid + 1}`}
              </p>
            </div>
            <button
              onClick={() => {
                SoundEffects.playPop();
                setSelectedPolaroid(null);
              }}
              className="absolute top-2 right-2 rounded-full w-8 h-8 flex items-center justify-center bg-black/10 hover:bg-black/20 text-white font-bold transition"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Gift Card View Modal */}
      {selectedGift !== null && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50 transition-all duration-300"
          onClick={() => {
            SoundEffects.playPop();
            setSelectedGift(null);
          }}
        >
          <div
            className="rounded-3xl bg-card p-8 max-w-md mx-4 shadow-2xl border-4 text-center animate-scale-up"
            style={{
              borderColor: "#ff7eb6",
              background: "linear-gradient(135deg, #fff5fa, #ffffff)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-3xl font-serif mb-4" style={{ color: "#d63384" }}>
              {GIFT_CARD_TITLES[selectedGift] || "A Special Wish"}
            </h2>
            <p
              className="text-lg leading-relaxed mb-6 font-medium italic"
              style={{ color: "#5a2a1a", fontFamily: "Lora, Georgia, serif" }}
            >
              "{GIFT_WISHES[selectedGift]}"
            </p>
            <button
              onClick={() => {
                SoundEffects.playPop();
                setSelectedGift(null);
              }}
              className="rounded-full px-6 py-2.5 text-sm font-semibold shadow-md transition hover:scale-105"
              style={{ background: "linear-gradient(135deg, #ff7eb6, #ff5ca8)", color: "white" }}
            >
              Thank you! ❤️
            </button>
          </div>
        </div>
      )}

      {/* Starry Wish View Modal */}
      {showStarWish && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50 transition-all duration-300"
          onClick={() => {
            SoundEffects.playPop();
            setShowStarWish(false);
          }}
        >
          <div
            className="rounded-3xl bg-card p-8 max-w-md mx-4 shadow-2xl border-4 text-center animate-scale-up"
            style={{
              borderColor: "#ffd166",
              background: "linear-gradient(135deg, #fffdf0, #ffffff)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-3xl font-serif mb-4" style={{ color: "#d63384" }}>
              A Starry Wish ⭐
            </h2>
            <p
              className="text-lg leading-relaxed mb-6 font-medium italic"
              style={{ color: "#5a2a1a", fontFamily: "Lora, Georgia, serif" }}
            >
              "Mỗi ngôi sao trên bầu trời là một lời chúc ngọt ngào gửi đến bạn. Hãy luôn lấp lánh và tỏa sáng như những vì sao nhé!"
            </p>
            <button
              onClick={() => {
                SoundEffects.playPop();
                setShowStarWish(false);
              }}
              className="rounded-full px-6 py-2.5 text-sm font-semibold shadow-md transition hover:scale-105"
              style={{ background: "linear-gradient(135deg, #ffd166, #ffae00)", color: "white" }}
            >
              Nhận điều ước! ❤️
            </button>
          </div>
        </div>
      )}

      <div className="absolute bottom-4 left-4 text-xs text-muted-foreground bg-card/60 backdrop-blur rounded px-3 py-1">
        Drag to rotate · Scroll to zoom
      </div>
    </div>
  );
}
