// nebulaShader.js
// Galaxy ripple nebula shader for deep space background
// Uses 3D world coordinates to avoid seams on sphere

const nebulaVertexShader = `
    varying vec2 vUv;
    varying vec3 vPosition;
    varying vec3 vNormal;
    varying vec3 vWorldPosition;

    void main() {
        vUv = uv;
        vPosition = position;
        vNormal = normalize(normalMatrix * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const nebulaFragmentShader = `
    uniform float time;
    uniform vec3 nebulaColor1;
    uniform vec3 nebulaColor2;
    uniform vec3 nebulaColor3;
    uniform float density;
    uniform float brightness;
    uniform vec2 resolution;
    uniform vec3 cameraRotation;

    varying vec2 vUv;
    varying vec3 vPosition;

    #define TWO_PI 6.2831853

    // Procedural hash function
    vec3 hash33(vec3 p) {
        p = fract(p * vec3(443.8975, 397.2973, 491.1871));
        p += dot(p.zxy, p.yxz + 19.27);
        return fract(vec3(p.x * p.y, p.z * p.x, p.y * p.z));
    }

    // 3D Voronoi noise
    float voronoi(vec3 p) {
        vec3 b, r, g = floor(p);
        p = fract(p);
        float d = 1.0;

        for(int j = -1; j <= 1; j++) {
            for(int i = -1; i <= 1; i++) {
                b = vec3(i, j, -1);
                r = b - p + hash33(g + b);
                d = min(d, dot(r, r));
                b.z = 0.0;
                r = b - p + hash33(g + b);
                d = min(d, dot(r, r));
                b.z = 1.0;
                r = b - p + hash33(g + b);
                d = min(d, dot(r, r));
            }
        }
        return d;
    }

    // FBM layers
    float noiseLayers(in vec3 p) {
        vec3 pp = vec3(0.0, 0.0, p.z + time * 0.01);
        float t = 0.0;
        float s = 0.0;
        float amp = 1.0;

        for (int i = 0; i < 5; i++) {
            t += voronoi(p + pp) * amp;
            p *= 2.0;
            pp *= 1.5;
            s += amp;
            amp *= 0.5;
        }
        return t / s;
    }

    // Rotation matrix
    mat2 rot(float th) {
        vec2 a = sin(vec2(1.5707963, 0.0) + th);
        return mat2(a, -a.y, a.x);
    }

    void main() {
        // Use normalized position as ray direction (seamless on sphere!)
        vec3 rd = normalize(vPosition);

        // Create 2D coordinate for ripple effect from 3D direction
        vec2 sphereUV = vec2(
            atan(rd.z, rd.x) / (2.0 * 3.14159265),
            asin(rd.y) / 3.14159265 + 0.5
        );

        float dd = length(rd.xy) * 0.025;

        // Apply ripple effect based on sphere position
        float rip = 0.5 + sin(length(sphereUV * 10.0) * 20.0 + time) * 0.5;
        rip = pow(rip * 0.38, 4.15);

        // Modulate the direction slightly with ripple
        vec3 rdModulated = rd * (1.0 + rip * 0.15);
        rdModulated.xy *= rot(dd - time * 0.025);

        // Add camera rotation offset for parallax
        rdModulated += cameraRotation * 0.1;
        rdModulated *= 2.0;

        rd = rdModulated;

        // Calculate noise
        float c = noiseLayers(rd * 1.85);
        float oc = c;
        c = max(c + dot(hash33(rd) * 2.0 - 1.0, vec3(0.006)), 0.0);
        c = pow(c * 1.55, 2.5);

        // Color gradients
        vec3 col = nebulaColor1 * vec3(0.55, 0.5, 1.25);
        vec3 col2 = nebulaColor2 * vec3(1.95, 0.95, 1.4) * 5.0;

        // Pulsing effect
        float pulse2 = voronoi(vec3(rd.xy * 1.5, time * 0.255));
        float pulse = pow(oc * 1.35, 4.0);

        // Mix colors
        col = mix(col, col2, pulse * pulse2) * c * brightness;

        // Apply gamma correction
        vec3 finalColor = sqrt(col);

        // Calculate alpha based on brightness
        float alpha = length(finalColor) * density * 0.1;

        gl_FragColor = vec4(finalColor, alpha);
    }
`;

// Create nebula material
function createNebulaMaterial(width, height) {
    return new THREE.ShaderMaterial({
        vertexShader: nebulaVertexShader,
        fragmentShader: nebulaFragmentShader,
        uniforms: {
            time: { value: 0 },
            nebulaColor1: { value: new THREE.Color(0.55, 0.5, 1.25) },   // Purple base
            nebulaColor2: { value: new THREE.Color(1.95, 0.95, 1.4) },   // Pink/bright
            nebulaColor3: { value: new THREE.Color(0.2, 0.4, 0.8) },     // Blue accent
            density: { value: 1.5 },      // Density for alpha
            brightness: { value: 0.3 },   // Brightness multiplier
            resolution: { value: new THREE.Vector2(width, height) },
            cameraRotation: { value: new THREE.Vector3(0, 0, 0) }
        },
        transparent: true,
        depthWrite: false,
        depthTest: true,
        side: THREE.BackSide,  // View from inside the sphere
        blending: THREE.AdditiveBlending
    });
}

// Create nebula sphere with seamless texture
function createNebulaSphere(radius = 8000) {
    // Use high segment count for smooth sphere
    const geometry = new THREE.SphereGeometry(radius, 64, 64);
    const material = createNebulaMaterial(window.innerWidth, window.innerHeight);
    const nebula = new THREE.Mesh(geometry, material);

    nebula.renderOrder = -999; // Render first (background)

    return nebula;
}

// Update nebula shader
function updateNebulaShader(nebula, camera, time) {
    if (nebula && nebula.material && nebula.material.uniforms) {
        nebula.material.uniforms.time.value = time;

        // Update camera rotation for parallax effect
        nebula.material.uniforms.cameraRotation.value.set(
            camera.rotation.x * 0.5,
            camera.rotation.y * 0.5,
            camera.rotation.z * 0.5
        );

        // Keep nebula centered on camera
        nebula.position.copy(camera.position);

        // Update resolution if window resized
        nebula.material.uniforms.resolution.value.set(window.innerWidth, window.innerHeight);
    }
}
