"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Form, Input, Button, Typography, message } from 'antd';
import { gsap } from 'gsap';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createSupabaseBrowserClient } from '@/lib/supabase-client';

const { Text } = Typography;

declare global {
  interface Window {
    startDraggingCard?: (cardId: string, clientX: number, clientY: number, targetEl: HTMLDivElement) => void;
  }
}

// High-fidelity Brand SVG Icons
const GoogleIcon = () => (
  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
  </svg>
);

const InstagramIcon = () => (
  <img src="/Instagram.png" alt="Instagram" className="w-[65px] h-[65px] lg:w-[80px] lg:h-[80px] object-contain select-none pointer-events-none" />
);

const FacebookIcon = () => (
  <img src="/Facebook.png" alt="Facebook" className="w-[75px] h-[75px] lg:w-[90px] lg:h-[90px] object-contain select-none pointer-events-none" />
);

const YoutubeIcon = () => (
  <img src="/YouTube.png" alt="YouTube" className="w-[65px] h-[65px] lg:w-[80px] lg:h-[80px] object-contain select-none pointer-events-none" />
);

const XIcon = () => (
  <img src="/X.png" alt="X" className="w-[80px] h-[80px] lg:w-[100px] lg:h-[100px] object-contain select-none pointer-events-none" />
);

const LinkedinIcon = () => (
  <img src="/LinkedIn.png" alt="LinkedIn" className="w-[80px] h-[80px] lg:w-[100px] lg:h-[100px] object-contain select-none pointer-events-none" />
);

const PinterestIcon = () => (
  <img src="/Pinterest.png" alt="Pinterest" className="w-[70px] h-[70px] lg:w-[88px] lg:h-[88px] object-contain select-none pointer-events-none" />
);


export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const parentRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const cardIds = ['instagram', 'facebook', 'youtube', 'x', 'linkedin', 'pinterest'];

  useEffect(() => {
    const parentElement = parentRef.current;
    if (!parentElement) return;

    let animationFrameId: number;

    // Small delay to ensure the DOM layout is stable before measuring
    const initTimer = setTimeout(() => {
      const parentRect = parentElement.getBoundingClientRect();
      const cardBases: Record<string, { left: number; top: number; width: number; height: number; rotate: number }> = {};

      // Measure starting position for each card
      cardIds.forEach(id => {
        const el = cardRefs.current[id];
        if (el) {
          const rect = el.getBoundingClientRect();
          cardBases[id] = {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            rotate: id === 'instagram' ? -15
              : id === 'facebook' ? 6
                : id === 'youtube' ? 18
                  : id === 'x' ? -10
                    : id === 'linkedin' ? -5
                      : 12
          };
        }
      });

      // Initialize physics data for each card (start high above screen, drop down)
      const physicsData: Record<string, {
        x: number;
        y: number;
        vx: number;
        vy: number;
        isDragging: boolean;
        lastX: number;
        lastY: number;
        baseLeft: number;
        baseTop: number;
        width: number;
        height: number;
        rotate: number;
      }> = {};

      cardIds.forEach(id => {
        const base = cardBases[id] || { left: 0, top: 0, width: 90, height: 90, rotate: 0 };
        physicsData[id] = {
          x: 0,
          y: -parentRect.height - 100 - Math.random() * 250, // high above ceiling
          vx: (Math.random() - 0.5) * 8,                     // slight random horizontal push
          vy: 6 + Math.random() * 6,                          // falling speed
          isDragging: false,
          lastX: 0,
          lastY: 0,
          baseLeft: base.left,
          baseTop: base.top,
          width: base.width,
          height: base.height,
          rotate: base.rotate
        };

        const el = cardRefs.current[id];
        if (el) {
          el.style.opacity = '1';
        }
      });

      const updatePhysics = () => {
        const currentParentRect = parentElement.getBoundingClientRect();

        // 1. Apply gravity, velocities and pointer tracking
        cardIds.forEach(id => {
          const card = physicsData[id];
          if (!card) return;

          if (card.isDragging) {
            // Track pointer movement velocity
            card.vx = card.x - card.lastX;
            card.vy = card.y - card.lastY;
            card.lastX = card.x;
            card.lastY = card.y;
          } else {
            // Gravity
            card.vy += 0.58;

            // Friction / Drag damping
            card.vx *= 0.99;
            card.vy *= 0.99;

            // Apply translation delta
            card.x += card.vx;
            card.y += card.vy;
          }
        });

        // 2. Card-to-card collisions (2 sub-steps for physics stability)
        for (let step = 0; step < 2; step++) {
          for (let i = 0; i < cardIds.length; i++) {
            for (let j = i + 1; j < cardIds.length; j++) {
              const idA = cardIds[i];
              const idB = cardIds[j];
              const cardA = physicsData[idA];
              const cardB = physicsData[idB];
              if (!cardA || !cardB) continue;

              const centerAX = cardA.baseLeft + cardA.x + cardA.width / 2;
              const centerAY = cardA.baseTop + cardA.y + cardA.height / 2;
              const centerBX = cardB.baseLeft + cardB.x + cardB.width / 2;
              const centerBY = cardB.baseTop + cardB.y + cardB.height / 2;

              const dx = centerAX - centerBX;
              const dy = centerAY - centerBY;
              const distance = Math.sqrt(dx * dx + dy * dy) || 0.1;

              // Compute bounding radius for circle collision detection (half card width)
              const radiusA = cardA.width / 2;
              const radiusB = cardB.width / 2;
              const minDistance = radiusA + radiusB;

              if (distance < minDistance) {
                const overlap = minDistance - distance;
                const nx = dx / distance;
                const ny = dy / distance;

                // Push cards apart based on drag states to prevent overlaps
                if (cardA.isDragging && !cardB.isDragging) {
                  cardB.x -= nx * overlap;
                  cardB.y -= ny * overlap;
                } else if (cardB.isDragging && !cardA.isDragging) {
                  cardA.x += nx * overlap;
                  cardA.y += ny * overlap;
                } else if (!cardA.isDragging && !cardB.isDragging) {
                  cardA.x += nx * overlap * 0.5;
                  cardA.y += ny * overlap * 0.5;
                  cardB.x -= nx * overlap * 0.5;
                  cardB.y -= ny * overlap * 0.5;
                }

                // Elastic collision velocity response
                const rvx = cardA.vx - cardB.vx;
                const rvy = cardA.vy - cardB.vy;
                const velAlongNormal = rvx * nx + rvy * ny;

                if (velAlongNormal < 0) {
                  const restitution = 0.5; // bounce elasticity factor
                  const impulse = -(1 + restitution) * velAlongNormal;

                  if (cardA.isDragging && !cardB.isDragging) {
                    cardB.vx -= impulse * nx;
                    cardB.vy -= impulse * ny;
                  } else if (cardB.isDragging && !cardA.isDragging) {
                    cardA.vx += impulse * nx;
                    cardA.vy += impulse * ny;
                  } else if (!cardA.isDragging && !cardB.isDragging) {
                    const impulseScalar = impulse / 2;
                    cardA.vx += impulseScalar * nx;
                    cardA.vy += impulseScalar * ny;
                    cardB.vx -= impulseScalar * nx;
                    cardB.vy -= impulseScalar * ny;
                  }
                }
              }
            }
          }
        }

        // 3. Wall boundaries check and DOM rendering
        cardIds.forEach(id => {
          const card = physicsData[id];
          const el = cardRefs.current[id];
          if (!card || !el) return;

          if (!card.isDragging) {
            const bounce = 0.65;
            const left = card.baseLeft + card.x;
            const right = left + card.width;
            const top = card.baseTop + card.y;
            const bottom = top + card.height;

            // Left wall
            if (left < currentParentRect.left) {
              card.x = currentParentRect.left - card.baseLeft;
              card.vx = -card.vx * bounce;
            }
            // Right wall
            else if (right > currentParentRect.right) {
              card.x = currentParentRect.right - card.baseLeft - card.width;
              card.vx = -card.vx * bounce;
            }

            // Ceiling
            if (top < currentParentRect.top) {
              card.y = currentParentRect.top - card.baseTop;
              card.vy = -card.vy * bounce;
            }
            // Floor
            else if (bottom > currentParentRect.bottom) {
              card.y = currentParentRect.bottom - card.baseTop - card.height;
              card.vy = -card.vy * bounce;
              card.vx *= 0.93; // ground friction
            }
          }

          // Render transform
          const scale = card.isDragging ? 1.12 : 1;
          const rotateAngle = card.isDragging ? card.rotate * 0.4 : card.rotate;
          el.style.transform = `translate3d(${card.x}px, ${card.y}px, 0) rotate(${rotateAngle}deg) scale(${scale})`;
        });

        animationFrameId = requestAnimationFrame(updatePhysics);
      };

      animationFrameId = requestAnimationFrame(updatePhysics);

      // Drag listener attachment
      window.startDraggingCard = (cardId: string, clientX: number, clientY: number, targetEl: HTMLDivElement) => {
        const card = physicsData[cardId];
        if (!card) return;

        card.isDragging = true;
        card.lastX = card.x;
        card.lastY = card.y;

        const currentRect = targetEl.getBoundingClientRect();
        const clickOffsetX = clientX - currentRect.left;
        const clickOffsetY = clientY - currentRect.top;

        const handlePointerMove = (moveEvent: MouseEvent | TouchEvent) => {
          const mX = 'touches' in moveEvent ? moveEvent.touches[0].clientX : moveEvent.clientX;
          const mY = 'touches' in moveEvent ? moveEvent.touches[0].clientY : moveEvent.clientY;

          const currentParentRect = parentElement.getBoundingClientRect();
          const targetLeft = mX - clickOffsetX;
          const targetTop = mY - clickOffsetY;

          // Clamping limits inside the brand panel
          const clampedLeft = Math.max(currentParentRect.left, Math.min(targetLeft, currentParentRect.right - card.width));
          const clampedTop = Math.max(currentParentRect.top, Math.min(targetTop, currentParentRect.bottom - card.height));

          card.x = clampedLeft - card.baseLeft;
          card.y = clampedTop - card.baseTop;
        };

        const handlePointerEnd = () => {
          card.isDragging = false;
          window.removeEventListener('mousemove', handlePointerMove);
          window.removeEventListener('mouseup', handlePointerEnd);
          window.removeEventListener('touchmove', handlePointerMove);
          window.removeEventListener('touchend', handlePointerEnd);
        };

        window.addEventListener('mousemove', handlePointerMove);
        window.addEventListener('mouseup', handlePointerEnd);
        window.addEventListener('touchmove', handlePointerMove, { passive: false });
        window.addEventListener('touchend', handlePointerEnd);
      };

      // Slide and fade-in the text with GSAP
      gsap.fromTo('.heading-text-gsap',
        { opacity: 0, y: 35 },
        { opacity: 1, y: 0, duration: 1.4, ease: 'power4.out', delay: 0.8 }
      );
    }, 150);

    return () => {
      clearTimeout(initTimer);
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, []);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        message.error(error.message);
        setLoading(false);
        return;
      }

      // Sync user to custom database tables (creates User and default Workspace)
      try {
        await fetch('/api/user/sync', { method: 'POST' });
      } catch (syncErr) {
        console.error('Failed to sync user:', syncErr);
      }

      message.success('Logged in successfully!');
      router.push('/dashboard');
    } catch (err: any) {
      message.error(err.message || 'An error occurred during login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#FFFFFF] flex flex-col lg:flex-row font-sans">

      {/* Left Side: Brand Panel - flush to left edge, margins on top/bottom only */}
      <div ref={parentRef} className="w-full lg:w-[45%] xl:w-[42%] bg-[#282828] relative p-8 md:p-12 lg:p-14 flex flex-col justify-between min-h-[580px] shadow-2xl overflow-hidden
        rounded-[20px] lg:rounded-none lg:rounded-r-[20px]
        m-4 lg:mt-6 lg:mb-6 lg:ml-0 lg:mr-0
      ">
        {/* Procedural Noise Overlay */}
        <div
          className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-[0.25]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 250 250' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Heading and Hand-drawn Badges - animated by GSAP */}
        <div className="relative z-10 heading-text-gsap opacity-0">
          <h1 className="text-white text-4xl md:text-5xl lg:text-[56px] font-black tracking-tight leading-[1.05] max-w-[480px] font-sans">
            Schedule Smarter. Grow Faster.
          </h1>

          {/* Hand-drawn badges & curved arrows */}
          <div className="relative mt-8 min-h-[120px]">
            {/* Arrow 1 */}
            <svg className="absolute left-[220px] -top-[10px] w-28 h-12 z-20" viewBox="0 0 100 40" fill="none" strokeLinecap="round">
              {/* Outline */}
              <path d="M5,5 Q40,1 85,22" stroke="black" strokeWidth="4" />
              <path d="M76,22 L85,22 L82,14" stroke="black" strokeWidth="4" />
              {/* Inner stroke */}
              <path d="M5,5 Q40,1 85,22" stroke="white" strokeWidth="2" />
              <path d="M76,22 L85,22 L82,14" stroke="white" strokeWidth="2" />
            </svg>
            {/* Badge 1 */}
            <div className="absolute left-[260px] top-[10px] bg-white border border-black px-4 py-1.5 rounded-xl shadow-md rotate-[4deg] shrink-0">
              <span className="text-black font-extrabold text-[13px] tracking-tight whitespace-nowrap">100% Secure</span>
            </div>

            {/* Arrow 2 */}
            <svg className="absolute left-[90px] top-[35px] w-24 h-16 z-20" viewBox="0 0 80 60" fill="none" strokeLinecap="round">
              {/* Outline */}
              <path d="M5,5 Q20,38 70,36" stroke="black" strokeWidth="4" />
              <path d="M60,41 L70,36 L63,29" stroke="black" strokeWidth="4" />
              {/* Inner stroke */}
              <path d="M5,5 Q20,38 70,36" stroke="white" strokeWidth="2" />
              <path d="M60,41 L70,36 L63,29" stroke="white" strokeWidth="2" />
            </svg>
            {/* Badge 2 */}
            <div className="absolute left-[150px] top-[65px] bg-white border border-black px-4 py-1.5 rounded-xl shadow-md -rotate-[2deg] shrink-0">
              <span className="text-black font-extrabold text-[13px] tracking-tight whitespace-nowrap">Connect all Social accounts</span>
            </div>
          </div>
        </div>

        {/* Fan Layout of Social Media Icons - Physics Bouncy Pile */}
        <div className="relative w-full max-w-[460px] lg:max-w-[580px] h-[230px] lg:h-[270px] mx-auto mt-auto mb-2 lg:mb-4 z-10 flex items-end justify-center">
          {/* Instagram Card */}
          <div
            ref={(el) => { cardRefs.current['instagram'] = el; }}
            onMouseDown={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('instagram', e.clientX, e.clientY, e.currentTarget);
              }
            }}
            onTouchStart={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('instagram', e.touches[0].clientX, e.touches[0].clientY, e.currentTarget);
              }
            }}
            className="absolute left-[5px] lg:left-[5px] bottom-[6px] lg:bottom-[8px] w-[125px] lg:w-[140px] h-[125px] lg:h-[140px] bg-white p-3 lg:p-3.5 rounded-[18px] lg:rounded-[20px] shadow-lg border border-gray-150 flex items-center justify-center select-none touch-none opacity-0 cursor-grab active:cursor-grabbing active:z-50"
          >
            <InstagramIcon />
          </div>

          {/* Facebook Card */}
          <div
            ref={(el) => { cardRefs.current['facebook'] = el; }}
            onMouseDown={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('facebook', e.clientX, e.clientY, e.currentTarget);
              }
            }}
            onTouchStart={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('facebook', e.touches[0].clientX, e.touches[0].clientY, e.currentTarget);
              }
            }}
            className="absolute left-[170px] lg:left-[200px] bottom-[8px] lg:bottom-[10px] w-[145px] lg:w-[160px] h-[145px] lg:h-[160px] bg-white p-3.5 lg:p-4 rounded-[18px] lg:rounded-[20px] shadow-lg border border-gray-150 flex items-center justify-center select-none touch-none opacity-0 cursor-grab active:cursor-grabbing active:z-50"
          >
            <FacebookIcon />
          </div>

          {/* YouTube Card */}
          <div
            ref={(el) => { cardRefs.current['youtube'] = el; }}
            onMouseDown={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('youtube', e.clientX, e.clientY, e.currentTarget);
              }
            }}
            onTouchStart={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('youtube', e.touches[0].clientX, e.touches[0].clientY, e.currentTarget);
              }
            }}
            className="absolute left-[350px] lg:left-[400px] bottom-[10px] lg:bottom-[12px] w-[120px] lg:w-[135px] h-[120px] lg:h-[135px] bg-white p-3 lg:p-3.5 rounded-[16px] lg:rounded-[18px] shadow-lg border border-gray-150 flex items-center justify-center select-none touch-none opacity-0 cursor-grab active:cursor-grabbing active:z-50"
          >
            <YoutubeIcon />
          </div>

          {/* X Card */}
          <div
            ref={(el) => { cardRefs.current['x'] = el; }}
            onMouseDown={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('x', e.clientX, e.clientY, e.currentTarget);
              }
            }}
            onTouchStart={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('x', e.touches[0].clientX, e.touches[0].clientY, e.currentTarget);
              }
            }}
            className="absolute left-[80px] lg:left-[100px] bottom-[4px] lg:bottom-[6px] w-[155px] lg:w-[180px] h-[155px] lg:h-[180px] bg-white p-3.5 lg:p-4 rounded-[20px] lg:rounded-[24px] shadow-xl border border-gray-150 flex items-center justify-center select-none touch-none opacity-0 cursor-grab active:cursor-grabbing active:z-50"
          >
            <XIcon />
          </div>

          {/* LinkedIn Card */}
          <div
            ref={(el) => { cardRefs.current['linkedin'] = el; }}
            onMouseDown={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('linkedin', e.clientX, e.clientY, e.currentTarget);
              }
            }}
            onTouchStart={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('linkedin', e.touches[0].clientX, e.touches[0].clientY, e.currentTarget);
              }
            }}
            className="absolute left-[265px] lg:left-[305px] bottom-[5px] lg:bottom-[6px] w-[150px] lg:w-[170px] h-[150px] lg:h-[170px] bg-white p-3.5 lg:p-4 rounded-[18px] lg:rounded-[20px] shadow-xl border border-gray-150 flex items-center justify-center select-none touch-none opacity-0 cursor-grab active:cursor-grabbing active:z-50"
          >
            <LinkedinIcon />
          </div>

          {/* Pinterest Card */}
          <div
            ref={(el) => { cardRefs.current['pinterest'] = el; }}
            onMouseDown={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('pinterest', e.clientX, e.clientY, e.currentTarget);
              }
            }}
            onTouchStart={(e) => {
              if ((window as any).startDraggingCard) {
                (window as any).startDraggingCard('pinterest', e.touches[0].clientX, e.touches[0].clientY, e.currentTarget);
              }
            }}
            className="absolute left-[410px] lg:left-[470px] bottom-[8px] lg:bottom-[10px] w-[135px] lg:w-[155px] h-[135px] lg:h-[155px] bg-white p-3.5 lg:p-4 rounded-[18px] lg:rounded-[20px] shadow-xl border border-gray-150 flex items-center justify-center select-none touch-none opacity-0 cursor-grab active:cursor-grabbing active:z-50"
          >
            <PinterestIcon />
          </div>
        </div>
      </div>

      {/* Right Side: Login Form Card */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 md:p-10 lg:p-16">
        <div className="w-full max-w-md bg-white border border-gray-100 rounded-[32px] p-8 md:p-10 shadow-sm">
          <div className="text-center mb-8">
            <h2 className="text-[26px] font-bold text-gray-900 tracking-tight mb-1 font-sans">Welcome back</h2>
            <Text className="text-sm text-gray-400 font-medium">Log in to manage your social channels.</Text>
          </div>

          {/* Google Login Button */}
          <button
            type="button"
            onClick={() => {
              message.loading('Redirecting to Google...', 0.8);
              setTimeout(() => router.push('/dashboard'), 800);
            }}
            className="w-full h-11 border border-gray-200 hover:border-gray-300 hover:bg-gray-50 bg-white rounded-xl shadow-sm flex items-center justify-center text-gray-700 font-bold text-sm transition-all mb-6"
          >
            <GoogleIcon />
            Log in with Google
          </button>

          {/* Or Divider */}
          <div className="flex items-center my-6">
            <div className="flex-grow border-t border-gray-100"></div>
            <span className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">or</span>
            <div className="flex-grow border-t border-gray-100"></div>
          </div>

          {/* Login Form */}
          <Form
            name="login"
            layout="vertical"
            onFinish={onFinish}
            requiredMark={false}
            className="space-y-5"
          >
            <Form.Item
              name="email"
              rules={[
                { required: true, message: 'Please input your email!' },
                { type: 'email', message: 'Please enter a valid email!' }
              ]}
              className="mb-4"
            >
              <div>
                <div className="flex items-center gap-0.5 mb-2">
                  <span className="text-red-500 font-bold text-sm">*</span>
                  <label className="text-[13px] font-bold text-gray-600 uppercase tracking-wider">Email Address</label>
                </div>
                <Input
                  placeholder="Himanshupundir506@gmail.com"
                  size="large"
                  className="w-full h-11 rounded-xl border-none bg-blue-50/50 hover:bg-blue-50/70 focus:bg-blue-50/70 focus:ring-2 focus:ring-[#282828] text-gray-800 font-medium px-4 transition-all"
                />
              </div>
            </Form.Item>

            <Form.Item
              name="password"
              rules={[{ required: true, message: 'Please input your password!' }]}
              className="mb-6"
            >
              <div>
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-0.5">
                    <span className="text-red-500 font-bold text-sm">*</span>
                    <label className="text-[13px] font-bold text-gray-600 uppercase tracking-wider">Password</label>
                  </div>
                  <Link href="/forgot-password" className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <Input.Password
                  placeholder="••••••••••••"
                  size="large"
                  className="w-full h-11 rounded-xl border-none bg-blue-50/50 hover:bg-blue-50/70 focus:bg-blue-50/70 focus:ring-2 focus:ring-[#282828] text-gray-800 font-medium px-4 transition-all"
                />
              </div>
            </Form.Item>

            <Form.Item className="mb-0">
              <Button
                type="primary"
                htmlType="submit"
                loading={loading}
                className="w-full h-11 bg-[#282828] hover:bg-[#383838] border-none rounded-xl text-white font-extrabold tracking-wide shadow-md transition-all text-sm uppercase"
              >
                Log In
              </Button>
            </Form.Item>
          </Form>

          {/* Bottom Register Redirect */}
          <div className="text-center mt-8">
            <Text className="text-[13px] text-gray-400 font-medium">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-blue-600 font-bold hover:text-blue-800 hover:underline">
                Sign up for free
              </Link>
            </Text>
          </div>
        </div>
      </div>
    </div>
  );
}
