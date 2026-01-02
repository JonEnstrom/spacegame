// starfieldShader.js
// Enhanced starfield shader for space environment

// ===== ENHANCED STARFIELD SHADER =====
// Creates twinkling stars with depth and variation
const starfieldVertexShader = `
    attribute float size;
    attribute float alpha;
    
    varying float vAlpha;
    
    void main() {
        vAlpha = alpha;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * (1800.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const starfieldFragmentShader = `
    uniform float time;
    
    varying float vAlpha;
    
    void main() {
        // Circular point shape
        vec2 center = gl_PointCoord - vec2(0.5);
        float dist = length(center);
        
        if (dist > 0.5) discard;
        
        // Soft edge
        float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
        
        // Twinkling effect
        float twinkle = sin(time * 3.0 + vAlpha * 100.0) * 0.3 + 0.7;
        
        // Color variation (most white, some blue/yellow tint)
        vec3 color = vec3(1.0, 0.95 + sin(vAlpha * 10.0) * 0.05, 0.9 + cos(vAlpha * 15.0) * 0.1);
        
        gl_FragColor = vec4(color, alpha * vAlpha * twinkle);
    }
`;

// Create enhanced starfield
function createEnhancedStarfield() {
    const starsGeometry = new THREE.BufferGeometry();
    
    const positions = [];
    const sizes = [];
    const alphas = [];
    
    for (let i = 0; i < 15000; i++) {
        const x = (Math.random() - 0.5) * 8000;
        const y = (Math.random() - 0.5) * 8000;
        const z = (Math.random() - 0.5) * 8000;
        positions.push(x, y, z);
        
        // Varied star sizes
        sizes.push(Math.random() * 2.0 + 0.5);
        
        // Varied brightness
        alphas.push(Math.random() * 0.6 + 0.4);
    }
    
    starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    starsGeometry.setAttribute('size', new THREE.Float32BufferAttribute(sizes, 1));
    starsGeometry.setAttribute('alpha', new THREE.Float32BufferAttribute(alphas, 1));
    
    const starsMaterial = new THREE.ShaderMaterial({
        vertexShader: starfieldVertexShader,
        fragmentShader: starfieldFragmentShader,
        uniforms: {
            time: { value: 0 }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    
    return new THREE.Points(starsGeometry, starsMaterial);
}

