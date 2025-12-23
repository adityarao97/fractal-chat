'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useTheme } from 'next-themes';

const ForceGraph3D = dynamic(() => import('react-force-graph-3d'), { ssr: false });

interface GraphData {
    nodes: any[];
    links: any[];
}

interface GraphViewProps {
    data: GraphData;
    onNodeClick?: (node: any) => void;
}

export default function GraphView({ data }: GraphViewProps) {
    const graphRef = useRef<any>(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
    const containerRef = useRef<HTMLDivElement>(null);
    const [hoverNode, setHoverNode] = useState<any>(null);
    const { theme } = useTheme();
    const userInteractingRef = useRef(false);
    const hoverNodeRef = useRef<any>(null);
    const interactionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const getThemeMessage = (theme?: string) => {
        const messages: Record<string, string> = {
            'system': 'Your knowledge, beautifully connected.',
            'clair-obscure': 'Where shadows meet light, ideas interconnect.',
            'batman': 'The network rises in the darkness.',
            'harry-potter': 'The web of magic and memory unfolds.',
            'rdr2': 'Every trail leads somewhere, partner.',
            'coding': 'The neural network of your thoughts.',
            'one-piece': 'Navigate the seas of endless memories.',
            'bleach': 'Souls and stories, infinitely linked.',
            'naruto': 'Bound by the threads of determination.',
            'solo-leveling': 'Level up through connected wisdom.',
        };
        return messages[theme || 'system'] || messages['system'];
    };

    const getThemeColors = () => {
        const isDark = theme !== 'light';
        return {
            linkColor: isDark ? 'rgba(94, 234, 212, 0.2)' : 'rgba(20, 184, 166, 0.25)',
            userNode: isDark ? '#a78bfa' : '#a855f7',
            categoryNode: isDark ? '#60a5fa' : '#0ea5e9',
            factNode: isDark ? '#34d399' : '#22c55e',
            threadNode: isDark ? '#fbbf24' : '#f59e0b',
            ambientLight: isDark ? '#a78bfa' : '#8b5cf6',
        };
    };

    const colors = getThemeColors();

    useEffect(() => {
        if (containerRef.current) {
            setDimensions({
                width: containerRef.current.offsetWidth,
                height: containerRef.current.offsetHeight,
            });
        }

        const resizeObserver = new ResizeObserver((entries) => {
            if (entries[0]) {
                setDimensions({
                    width: entries[0].contentRect.width,
                    height: entries[0].contentRect.height,
                });
            }
        });

        if (containerRef.current) {
            resizeObserver.observe(containerRef.current);
        }

        return () => resizeObserver.disconnect();
    }, []);

    // DEAD SIMPLE ROTATION - STARTS IMMEDIATELY
    useEffect(() => {
        console.log('[GraphView] 🚀 rotation effect starting...');

        const startRotation = () => {
            if (!graphRef.current) {
                console.log('[GraphView] ❌ No graph ref yet, will retry...');
                setTimeout(startRotation, 100);
                return;
            }

            const graph = graphRef.current;
            const camera = graph.camera();

            if (!camera) {
                console.log('[GraphView] ❌ No camera yet, will retry...');
                setTimeout(startRotation, 100);
                return;
            }

            console.log('[GraphView] ✅ STARTING ROTATION NOW!');

            // Configure forces
            if (graph.d3Force) {
                graph.d3Force('charge').strength(-1200);
                graph.d3Force('link').distance(200);
            }

            let angle = 0;
            const distance = 1200;
            const speed = 0.001; // Gentle rotation speed
            let count = 0;

            const rotate = () => {
                // Only update camera if user is NOT interacting AND not hovering
                // Check refs for current values to avoid recreation of this loop
                if (!userInteractingRef.current && !hoverNodeRef.current) {
                    angle += speed;

                    const x = distance * Math.sin(angle);
                    const z = distance * Math.cos(angle);
                    const y = 150;

                    camera.position.set(x, y, z);
                    camera.lookAt(0, 0, 0);
                    camera.updateProjectionMatrix();

                    count++;
                    if (count % 30 === 0) {
                        console.log(`[GraphView] 🔄 angle=${angle.toFixed(2)} x=${x.toFixed(0)} z=${z.toFixed(0)}`);
                    }
                }

                requestAnimationFrame(rotate);
            };

            rotate();
        };

        startRotation();
    }, []); // Empty deps - run once only

    const handleInteractionStart = () => {
        userInteractingRef.current = true;
        if (interactionTimeoutRef.current) {
            clearTimeout(interactionTimeoutRef.current);
        }
    };

    const handleInteractionEnd = () => {
        // Resume rotation after 1 second of no interaction
        if (interactionTimeoutRef.current) {
            clearTimeout(interactionTimeoutRef.current);
        }
        interactionTimeoutRef.current = setTimeout(() => {
            userInteractingRef.current = false;
        }, 1000);
    };

    const handleWheel = () => {
        // For wheel events, do both start and end to auto-resume
        handleInteractionStart();
        handleInteractionEnd();
    };

    const handleNodeHover = (node: any) => {
        setHoverNode(node);
        hoverNodeRef.current = node;
    };

    return (
        <div
            ref={containerRef}
            className="w-full h-full relative overflow-hidden bg-transparent"
            onMouseDown={handleInteractionStart}
            onMouseUp={handleInteractionEnd}
            onTouchStart={handleInteractionStart}
            onTouchEnd={handleInteractionEnd}
            onWheel={handleWheel}
        >
            <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-50 pointer-events-none">
                <div className="text-center px-6 py-3 bg-card/80 backdrop-blur-md rounded-full border border-border shadow-2xl">
                    <div className="text-sm font-medium bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                        {getThemeMessage(theme)}
                    </div>
                </div>
            </div>

            <ForceGraph3D
                ref={graphRef}
                width={dimensions.width}
                height={dimensions.height}
                graphData={data}
                backgroundColor="rgba(0,0,0,0)"
                enableNodeDrag={true}
                enableNavigationControls={true}
                onNodeDrag={() => handleInteractionStart()}
                onNodeDragEnd={() => handleInteractionEnd()}
                linkColor={() => colors.linkColor}
                linkWidth={2}
                linkOpacity={0.5}
                linkDirectionalParticles={3}
                linkDirectionalParticleSpeed={0.008}
                onNodeHover={handleNodeHover}
                nodeVal={(node: any) => {
                    if (node.group === 'user') return 25;
                    if (node.group === 'category') return 15;
                    if (node.group === 'sun') return 12;
                    return 8;
                }}
                nodeColor={(node: any) => {
                    if (node === hoverNode) return '#ffffff';
                    if (node.group === 'user') return colors.userNode;
                    if (node.group === 'category') return colors.categoryNode;
                    if (node.group === 'sun') return colors.threadNode;
                    return colors.factNode;
                }}
                nodeThreeObject={(node: any) => {
                    if (typeof window === 'undefined') return undefined;
                    const THREE = require('three');
                    const isHovered = node === hoverNode;
                    let color = colors.factNode;
                    let size = 8;

                    if (node.group === 'user') { color = colors.userNode; size = 25; }
                    else if (node.group === 'category') { color = colors.categoryNode; size = 15; }
                    else if (node.group === 'sun') { color = colors.threadNode; size = 12; }

                    if (isHovered) { color = '#ffffff'; size *= 1.2; }

                    const geometry = new THREE.SphereGeometry(size, 32, 32);
                    const material = new THREE.MeshStandardMaterial({
                        color: color,
                        emissive: color,
                        emissiveIntensity: isHovered ? 0.8 : 0.4,
                        metalness: 0.3,
                        roughness: 0.4,
                    });

                    const sphere = new THREE.Mesh(geometry, material);

                    const glowGeometry = new THREE.SphereGeometry(size * 1.3, 32, 32);
                    const glowMaterial = new THREE.MeshBasicMaterial({
                        color: color,
                        transparent: true,
                        opacity: isHovered ? 0.3 : 0.15,
                    });
                    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
                    sphere.add(glow);

                    return sphere;
                }}
                nodeLabel={(node: any) => `<div style="background: rgba(0,0,0,0.85); padding: 8px 14px; border-radius: 8px; color: white; font-weight: 500; border: 1px solid ${colors.userNode}; font-family: sans-serif;">${node.name}</div>`}
                showNavInfo={false}
            />
        </div>
    );
}
