import { useState, useEffect, useRef } from 'react';
import { Eye, FileSearch, CreditCard, FilePlus, Settings, ClipboardList, Search, BadgeCheck, Link as LinkIcon, GitBranch, Hash, IdCard } from 'lucide-react';

const CARD_DATA = [
  { title: 'Card View', icon: Eye, content: 'This module allows users to view and manage card information, status, records, and associated details.' },
  { title: 'Agreement View', icon: FileSearch, content: 'This module allows users to view, verify, and manage existing agreement documents and their associated statuses.' },
  { title: 'Card Entry', icon: CreditCard, content: 'This module allows users to register new cards into the system and assign them to specific user profiles.' },
  { title: 'Agreement Entry', icon: FilePlus, content: 'This module allows users to create and manage agreement records and related information.' },
  { title: 'Card Operation', icon: Settings, content: 'This module allows users to perform lifecycle operations on cards such as activation, suspension, and revocation.' },
  { title: 'Agreement Operation', icon: ClipboardList, content: 'This module allows users to perform lifecycle operations on agreements including renewals, terminations, and amendments.' },
  { title: 'Search Bar', icon: Search, content: 'This module provides advanced global search capabilities to instantly locate records across the entire system.' },
  { title: 'View Registration ID', icon: BadgeCheck, content: 'This module allows users to securely query and verify system registration IDs for compliance tracking.' },
  { title: 'View Reference ID', icon: LinkIcon, content: 'This module allows users to look up reference IDs tied to specific transactions and historical logs.' },
  { title: 'View Version Number', icon: GitBranch, content: 'This module allows users to track document and system versioning for audit and update purposes.' },
  { title: 'View Serial Number', icon: Hash, content: 'This module allows users to check hardware or document serial numbers for authenticity verification.' },
  { title: 'View ID Card Number', icon: IdCard, content: 'This module allows users to securely retrieve and validate specific ID card numbers issued by the authority.' }
];

export default function InteractiveStampPad() {
  const [isOpen, setIsOpen] = useState(false);
  const [rotation, setRotation] = useState({ x: 55, y: -15 });
  const [activeCard, setActiveCard] = useState(null);
  const [isStampAnimating, setIsStampAnimating] = useState(false);
  const [targetCardIndex, setTargetCardIndex] = useState(null);
  
  const isDragging = useRef(false);
  const previousPos = useRef({ x: 0, y: 0 });
  const hasDragged = useRef(false);
  const stampAnimTimeoutRef = useRef(null);

  // Generate 3D layers for the red wooden stamp
  const rubberLayers = [];
  for (let z = 1; z <= 4; z += 1) {
    rubberLayers.push(
      <div
        key={`rubber-${z}`}
        className="absolute rounded-full border border-black/40"
        style={{
          width: '74px',
          height: '74px',
          left: 'calc(50% - 37px)',
          top: 'calc(50% - 37px)',
          transform: `translateZ(${z}px)`,
          background: '#262626',
        }}
      />
    );
  }

  const baseLayers = [];
  for (let z = 5; z <= 12; z += 1) {
    baseLayers.push(
      <div
        key={`base-${z}`}
        className="absolute rounded-full border border-red-950/5"
        style={{
          width: '78px',
          height: '78px',
          left: 'calc(50% - 39px)',
          top: 'calc(50% - 39px)',
          transform: `translateZ(${z}px)`,
          background: `radial-gradient(circle at 35% 35%, #ef4444 0%, #dc2626 50%, #991b1b 100%)`,
        }}
      />
    );
  }

  const neckLayers = [];
  for (let z = 13; z <= 45; z += 1.5) {
    let diameter = 20;
    if (z <= 28) {
      const t = (z - 13) / (28 - 13);
      diameter = 26 - t * 14;
    } else {
      const t = (z - 28) / (45 - 28);
      diameter = 12 + t * 6;
    }
    neckLayers.push(
      <div
        key={`neck-${z}`}
        className="absolute rounded-full border border-red-950/5"
        style={{
          width: `${diameter}px`,
          height: `${diameter}px`,
          left: `calc(50% - ${diameter/2}px)`,
          top: `calc(50% - ${diameter/2}px)`,
          transform: `translateZ(${z}px)`,
          background: `radial-gradient(circle at 35% 35%, #ef4444 0%, #b91c1c 70%, #7f1d1d 100%)`,
        }}
      />
    );
  }

  const knobLayers = [];
  const zKnobStart = 46;
  const zKnobEnd = 76;
  const zKnobCenter = 61;
  const RKnob = 15;
  for (let z = zKnobStart; z <= zKnobEnd; z += 1.2) {
    const dist = z - zKnobCenter;
    const radius = Math.sqrt(Math.max(0, RKnob * RKnob - dist * dist));
    const diameter = radius * 2;
    if (diameter > 1) {
      knobLayers.push(
        <div
          key={`knob-${z}`}
          className="absolute rounded-full border border-red-950/10"
          style={{
            width: `${diameter}px`,
            height: `${diameter}px`,
            left: `calc(50% - ${diameter/2}px)`,
            top: `calc(50% - ${diameter/2}px)`,
            transform: `translateZ(${z}px)`,
            background: `radial-gradient(circle at 35% 35%, #fca5a5 0%, #dc2626 50%, #7f1d1d 100%)`,
          }}
        />
      );
    }
  }

  useEffect(() => {
    const handlePointerMove = (e) => {
      if (!isDragging.current) return;
      
      const deltaX = e.clientX - previousPos.current.x;
      const deltaY = e.clientY - previousPos.current.y;
      
      if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
        hasDragged.current = true;
      }

      setRotation(prev => ({
        x: Math.max(-80, Math.min(80, prev.x - deltaY * 0.6)),
        y: prev.y + deltaX * 0.6
      }));
      
      previousPos.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = () => {
      isDragging.current = false;
      document.body.style.cursor = 'default';
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  const handlePointerDown = (e) => {
    // Only drag if not interacting with the modal
    if (activeCard) return;
    isDragging.current = true;
    hasDragged.current = false;
    previousPos.current = { x: e.clientX, y: e.clientY };
    document.body.style.cursor = 'grabbing';
  };

  const handleLidClick = (e) => {
    e.stopPropagation();
    if (!hasDragged.current) {
      setIsOpen(!isOpen);
    }
  };

  return (
    <div 
      className="min-h-screen w-full bg-white flex flex-col items-center justify-center overflow-hidden font-sans cursor-grab active:cursor-grabbing select-none relative"
      onPointerDown={handlePointerDown}
    >
      <style>
        {`
          @keyframes modalFadeIn {
            from { opacity: 0; transform: scale(0.95) translateY(10px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
          }
          .animate-modal {
            animation: modalFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          }
          @keyframes overlayFadeIn {
            from { opacity: 0; backdrop-filter: blur(0px); }
            to { opacity: 1; backdrop-filter: blur(4px); }
          }
          .animate-overlay {
            animation: overlayFadeIn 0.3s ease-out forwards;
          }
        `}
      </style>
      
      {isStampAnimating && targetCardIndex !== null && (() => {
        const col = targetCardIndex % 3;
        const row = Math.floor(targetCardIndex / 3);
        
        // --- Card position on the back face (360x220 element) ---
        // Back face has p-[16px] → inner 328x188
        // Grid inside has p-1.5 (6px) and gap-1.5 (6px), 3 cols × 4 rows
        const cardW = (328 - 12 - 12) / 3;  // ≈101.33 (inner width minus grid padding minus gaps)
        const cardH = (188 - 12 - 18) / 4;  // ≈39.5  (inner height minus grid padding minus gaps)
        const cardCX = 16 + 6 + col * (cardW + 6) + cardW / 2;  // 72.67, 180, 287.33
        const cardCY = 16 + 6 + row * (cardH + 6) + cardH / 2;  // 41.75, 87.25, 132.75, 178.25
        
        // --- Transform chain to get card world position ---
        // Back face: rotateX(180deg) with origin at center (180, 110)
        //   (bx, by) → (bx, 220 - by)  in lid local space
        // Lid pivot: origin-top (180, 0), translateZ(2px) rotateX(90deg)
        //   (lx, ly) → world (lx, 0, ly + 2)
        // However, a positive 90deg rotateX swings +Y to +Z.
        // So the lid bottom (Y=220) goes to Z=+220 (towards viewer).
        
        // Translation deltas from stamp center (180, 110, 0):
        const dx = cardCX - 180;
        const targetZ = 222 - cardCY;  // POSITIVE Z (lid opens towards viewer)
        
        // rotateX(-90deg) makes rubber face upward (-Y) toward card surface (which faces down +Y)
        const liftZ = 80;
        const hoverDY = -150;   // hover above card surface
        const pressDY = -110;   // press rubber onto card surface

        return (
          <style>
            {`
              @keyframes stampToCard_${targetCardIndex} {
                0%   { transform: translateZ(0px) rotateX(0deg); }
                15%  { transform: translateZ(${liftZ}px) rotateX(0deg); }
                35%  { transform: translateX(${dx}px) translateY(${hoverDY}px) translateZ(${targetZ}px) rotateX(-90deg); }
                45%  { transform: translateX(${dx}px) translateY(${pressDY}px) translateZ(${targetZ}px) rotateX(-90deg); }
                55%  { transform: translateX(${dx}px) translateY(${pressDY}px) translateZ(${targetZ}px) rotateX(-90deg); }
                65%  { transform: translateX(${dx}px) translateY(${hoverDY}px) translateZ(${targetZ}px) rotateX(-90deg); }
                85%  { transform: translateZ(${liftZ}px) rotateX(0deg); }
                100% { transform: translateZ(0px) rotateX(0deg); }
              }
            `}
          </style>
        );
      })()}

      <div className="absolute top-10 text-gray-400 font-medium tracking-wide pointer-events-none">
        Click and drag to rotate in 3D
      </div>

      {/* 3D Scene Wrapper - Scaled for responsiveness across devices */}
      <div 
        className="relative scale-[0.85] sm:scale-95 md:scale-100 lg:scale-110 transition-transform duration-300"
        style={{ perspective: '1500px', perspectiveOrigin: '50% 50%' }}
      >
        {/* Main Pad Container - Rotated dynamically by mouse */}
        <div 
          className="relative"
          style={{ 
            transformStyle: 'preserve-3d', 
            transform: `rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
          }}
        >
          
          {/* True 3D Ground Shadow behind the base */}
          <div 
            className="absolute inset-0 rounded-[10px] bg-black/50 blur-[20px] transition-all duration-[800ms] ease-in-out -z-20"
            style={{
              transform: isOpen ? 'translateZ(-40px) scale(1.08)' : 'translateZ(-15px) scale(1.02)',
              opacity: isOpen ? 0.15 : 0.4
            }}
          />

          {/* BASE THICKNESS LAYERS (Simulating 3D base depth) */}
          {[1, 2, 3, 4, 5, 6, 7, 8].map(z => (
            <div 
              key={`base-layer-${z}`}
              className="absolute inset-0 rounded-[10px] bg-[#122485] border border-black/10" 
              style={{ transform: `translateZ(-${z}px)` }} 
            />
          ))}

          {/* BASE FRONT FACE (Blue case) */}
          <div 
            className="relative w-[360px] h-[220px] rounded-[10px] p-[16px] bg-gradient-to-br from-[#2040d4] to-[#1830b0] shadow-2xl"
            style={{
              transformStyle: 'preserve-3d',
              transform: 'translateZ(0px)',
              boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.15)`
            }}
          >
            {/* Inner Recessed Ink Well */}
            <div 
              className="w-full h-full rounded-md bg-[#080e28] p-1.5 shadow-[inset_0_4px_15px_rgba(0,0,0,0.8)] relative"
              style={{ transformStyle: 'preserve-3d' }}
            >
              
              {/* Sponge / Ink Pad */}
              <div 
                className="w-full h-full rounded relative overflow-hidden"
                style={{
                  background: `
                    radial-gradient(ellipse at 35% 40%, rgba(15, 20, 60, 0.7) 0%, transparent 60%),
                    radial-gradient(ellipse at 65% 60%, rgba(10, 12, 50, 0.5) 0%, transparent 55%),
                    linear-gradient(135deg, #081224 0%, #0c1830 30%, #081224 55%, #0e1f3d 80%, #081224 100%)
                  `,
                  boxShadow: `
                    inset 0 5px 20px rgba(0, 0, 0, 0.6),
                    inset 0 -2px 10px rgba(0, 0, 0, 0.3)
                  `
                }}
              >
                {/* Sponge Texture */}
                <div 
                  className="absolute inset-0 opacity-20"
                  style={{
                    backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.1) 1px, transparent 1px)',
                    backgroundSize: '4px 4px'
                  }}
                />
                {/* Subtle wet sheen */}
                <div className="absolute top-3 left-3 w-[45%] h-8 rounded-full opacity-10 bg-[radial-gradient(ellipse,rgba(255,255,255,0.6)_0%,transparent_70%)]" />
              </div>
              
              {/* Dynamic shadow cast by the lid onto the ink pad */}
              <div 
                className="absolute inset-0 bg-black pointer-events-none transition-opacity duration-[800ms] ease-in-out rounded-md"
                style={{ opacity: isOpen ? 0.05 : 0.8 }}
              />

              {/* 3D Physical Stamp standing statically on the sponge */}
              <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none transition-all duration-700 ease-[cubic-bezier(0.19,1,0.22,1)]"
                style={{
                  transformStyle: 'preserve-3d',
                  opacity: isOpen ? 1 : 0,
                  transform: isOpen 
                    ? (isStampAnimating && targetCardIndex === null ? 'translateZ(50px) rotateX(-5deg)' : 'translateZ(0px)') 
                    : 'translateZ(90px)',
                  animation: isStampAnimating && targetCardIndex !== null 
                    ? `stampToCard_${targetCardIndex} 2.5s cubic-bezier(0.4, 0, 0.2, 1) forwards` 
                    : 'none'
                }}
              >
                <div 
                  className="relative w-[100px] h-[100px]" 
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  {/* Rubber Layers (Dark) */}
                  {rubberLayers}
                  
                  {/* Wood Base Layers (Red) */}
                  {baseLayers}
                  
                  {/* Neck Layers (Red, Tapered) */}
                  {neckLayers}
                  
                  {/* Knob Layers (Red, Spherical) */}
                  {knobLayers}
                </div>
              </div>
            </div>
          </div>

          {/* HINGE - Connecting lid and base */}
          <div 
            className="absolute -top-[5px] left-[12%] right-[12%] h-[10px] rounded-full bg-gradient-to-b from-[#1c38cc] to-[#122485] z-40"
            style={{
              boxShadow: '0 3px 6px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.2)',
              transform: 'translateZ(1px)'
            }}
          >
             <div className="absolute top-[1.5px] left-[5%] right-[5%] h-[2px] rounded-full bg-gradient-to-r from-transparent via-white/25 to-transparent" />
          </div>

          {/* LID PIVOT */}
          <div
            className="absolute inset-0 z-30 origin-top transition-transform duration-[800ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]"
            style={{
              transformStyle: 'preserve-3d',
              transform: isOpen ? 'translateZ(2px) rotateX(90deg)' : 'translateZ(2px) rotateX(0deg)',
            }}
            onClick={handleLidClick}
            onPointerDown={(e) => e.stopPropagation()} // Let drag fall through but prevent initial interference
          >
            {/* LID THICKNESS LAYERS (Simulating 3D edge depth) */}
            {[1, 2, 3, 4, 5].map(z => (
              <div 
                key={`lid-layer-${z}`}
                className="absolute inset-0 bg-[#94a3b8] rounded-[10px] border border-black/5" 
                style={{ transform: `translateZ(${z}px)` }} 
              />
            ))}

            {/* LID FRONT FACE (White outer shell visible when closed) */}
            <div 
              className="absolute inset-0 bg-[#f8fafc] rounded-[10px] border border-black/10 overflow-hidden flex items-center justify-center"
              style={{
                transform: 'translateZ(6px)',
                backfaceVisibility: 'hidden',
                boxShadow: isOpen 
                  ? '0 -5px 15px rgba(0,0,0,0.1)' 
                  : '0 8px 25px rgba(0,0,0,0.2), 0 3px 10px rgba(0,0,0,0.1)'
              }}
            >
               {/* Company Name Logo */}
               <span 
                 className="text-4xl font-black text-slate-900 tracking-[0.2em] opacity-80 z-10 pointer-events-none drop-shadow-sm"
                 style={{ WebkitTextStroke: '1px rgba(0,0,0,0.1)' }}
               >
                 CRCCF
               </span>
               
               {/* Glossy highlight on top of white shell */}
               <div className="absolute top-0 left-0 right-0 h-[50%] bg-gradient-to-b from-white/90 to-transparent pointer-events-none z-20" />
            </div>

            {/* LID BACK FACE (Gray inner panel visible when open) */}
            <div 
              className="absolute inset-0 bg-[#e2e8f0] rounded-[10px] p-[16px] border border-black/20 flex items-center justify-center"
              style={{
                transform: 'translateZ(0px) rotateX(180deg)',
                backfaceVisibility: 'hidden',
                boxShadow: 'inset 0 0 10px rgba(0,0,0,0.05)'
              }}
            >
               {/* Dashboard Panel Inside Lid */}
               <div 
                  className="w-full h-full bg-[#e2e8f0] rounded-md relative overflow-hidden grid grid-cols-3 grid-rows-4 gap-1.5 p-1.5"
                  style={{
                    boxShadow: 'inset 0 3px 8px rgba(0,0,0,0.1), 0 1px 0 rgba(255,255,255,0.7)',
                    border: '1px solid rgba(0,0,0,0.05)'
                  }}
                >
                 {CARD_DATA.map((card, i) => (
                   <div 
                     key={`card-${i}`}
                     className="bg-white/80 backdrop-blur-md rounded-[6px] border border-white/60 shadow-[0_2px_4px_rgba(0,0,0,0.03)] flex flex-col items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:bg-white hover:-translate-y-[2px] hover:scale-[1.04] hover:shadow-[0_6px_14px_rgba(0,0,0,0.1)] cursor-pointer group z-10 w-full h-full p-1"
                     onClick={(e) => { 
                        e.stopPropagation(); 
                        if (isStampAnimating) return; // Prevent clicking while already animating
                        
                        if (stampAnimTimeoutRef.current) {
                          clearTimeout(stampAnimTimeoutRef.current);
                        }
                        
                        setTargetCardIndex(i);
                        setIsStampAnimating(true);
                        
                        // Open modal at the end of the 2500ms animation (after stamp returns to base)
                        setTimeout(() => {
                          setActiveCard(card);
                        }, 2500);

                        stampAnimTimeoutRef.current = setTimeout(() => {
                          setIsStampAnimating(false);
                          setTargetCardIndex(null);
                        }, 2500);
                     }}
                   >
                      {/* Lucide React Icon */}
                      <div className="w-5 h-5 mb-1 text-slate-400 group-hover:text-indigo-600 transition-colors duration-300 flex items-center justify-center shrink-0 drop-shadow-sm">
                        <card.icon strokeWidth={2.5} size={14} />
                      </div>
                      
                      {/* Card Title */}
                      <span className="text-[6px] leading-[1.1] text-center font-bold text-slate-500 uppercase group-hover:text-indigo-600 transition-colors duration-300">
                        {card.title}
                      </span>
                   </div>
                 ))}
                 
                 {/* Subtle inner reflection */}
                 <div className="absolute top-0 left-0 right-0 h-[40%] bg-gradient-to-b from-white/30 to-transparent pointer-events-none z-20" />
               </div>
            </div>
            
          </div>
          
        </div>
      </div>

      {/* Modern Content Modal Overlay */}
      {activeCard && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 animate-overlay"
          onPointerDown={(e) => {
            e.stopPropagation(); // prevent drag
          }}
          onClick={() => setActiveCard(null)}
        >
          {/* Modal Container */}
          <div 
            className="bg-white rounded-xl shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] w-full max-w-sm overflow-hidden animate-modal border border-slate-100"
            onClick={(e) => e.stopPropagation()} // prevent closing when clicking inside modal
          >
            {/* Modal Header */}
            <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex justify-between items-center">
              <h3 className="text-lg font-bold text-slate-800 uppercase tracking-wide">
                {activeCard.title}
              </h3>
              <button 
                onClick={() => setActiveCard(null)}
                className="text-slate-400 hover:text-slate-700 transition-colors w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-200"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
            
            {/* Modal Content */}
            <div className="p-6 bg-white">
              <p className="text-slate-600 leading-relaxed font-medium">
                {activeCard.content}
              </p>
            </div>
            
            {/* Modal Footer */}
            <div className="bg-slate-50 px-6 py-4 flex justify-end border-t border-slate-100">
              <button 
                onClick={() => setActiveCard(null)}
                className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all shadow-md hover:shadow-lg font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
              >
                Close Panel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
