// planetShader.js
// Enhanced planet shader with continents, oceans, clouds, ice caps, and realistic terrain

const planetVertexShader = `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vWorldPosition;
    varying vec2 vUv;
    varying vec3 vViewPosition;

    void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;

        // World position for clouds (doesn't rotate with mesh)
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;

        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;

        gl_Position = projectionMatrix * mvPosition;
    }
`;

const planetFragmentShader = `
    uniform vec3 planetColor;
    uniform vec3 lightPosition;
    uniform float time;
    uniform vec3 atmosphereColor;
    uniform float atmosphereIntensity;

    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vWorldPosition;
    varying vec2 vUv;
    varying vec3 vViewPosition;

    // 3D noise functions for seamless sphere mapping
    vec3 hash33(vec3 p) {
        p = fract(p * vec3(443.8975, 397.2973, 491.1871));
        p += dot(p.zxy, p.yxz + 19.27);
        return fract(vec3(p.x * p.y, p.z * p.x, p.y * p.z));
    }

    float noise3D(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);

        return mix(
            mix(mix(dot(hash33(i + vec3(0,0,0)), f - vec3(0,0,0)),
                    dot(hash33(i + vec3(1,0,0)), f - vec3(1,0,0)), f.x),
                mix(dot(hash33(i + vec3(0,1,0)), f - vec3(0,1,0)),
                    dot(hash33(i + vec3(1,1,0)), f - vec3(1,1,0)), f.x), f.y),
            mix(mix(dot(hash33(i + vec3(0,0,1)), f - vec3(0,0,1)),
                    dot(hash33(i + vec3(1,0,1)), f - vec3(1,0,1)), f.x),
                mix(dot(hash33(i + vec3(0,1,1)), f - vec3(0,1,1)),
                    dot(hash33(i + vec3(1,1,1)), f - vec3(1,1,1)), f.x), f.y), f.z);
    }

    // 3D Fractal Brownian Motion for complex terrain
    float fbm3D(vec3 p) {
        float value = 0.0;
        float amplitude = 5.5;
        float frequency = 1.0;

        for (int i = 0; i < 6; i++) {
            value += amplitude * noise3D(p * frequency);
            frequency *= 2.0;
            amplitude *= 0.5;
        }
        return value;
    }

    // 3D Voronoi-like cell pattern for continents
    float voronoi3D(vec3 p) {
        vec3 i_p = floor(p);
        vec3 f_p = fract(p);

        float minDist = 3.0;

        for (int z = -1; z <= 1; z++) {
            for (int y = -1; y <= 1; y++) {
                for (int x = -1; x <= 1; x++) {
                    vec3 neighbor = vec3(float(x), float(y), float(z));
                    vec3 point = hash33(i_p + neighbor);
                    vec3 diff = neighbor + point - f_p;
                    float dist = length(diff);
                    minDist = min(minDist, dist);
                }
            }
        }

        return minDist;
    }

    void main() {
        // Calculate lighting
        vec3 lightDir = normalize(lightPosition - vPosition);
        vec3 normal = normalize(vNormal);
        vec3 viewDir = normalize(vViewPosition);

        // Diffuse lighting
        float diff = max(dot(normal, lightDir), 0.0);

        // Enhanced specular for water/ice reflections
        vec3 reflectDir = reflect(-lightDir, normal);
        float spec = pow(max(dot(viewDir, reflectDir), 0.0), 64.0);

        // Use 3D position for seamless terrain generation
        vec3 terrainPos = normalize(vPosition) * 1.5;
        float continents = fbm3D(terrainPos);
        float mountains = fbm3D(terrainPos * 2.5) * 1.5;
        float details = fbm3D(terrainPos * 6.0) * 0.75;

        // Combine terrain features
        float terrain = continents + mountains + details;
        terrain = smoothstep(0.3, 0.7, terrain);

        // Voronoi for tectonic/region variation
        float regions = voronoi3D(normalize(vPosition) * 0.8);

        // Cloud layer (animated) - use world position so clouds move independently of mesh rotation
        vec3 cloudPos = normalize(vWorldPosition) * 1.0;
        float clouds = fbm3D(cloudPos + vec3(time * 0.05, 0.0, 0.0));
        clouds += fbm3D(cloudPos * 2.0 - vec3(time * 0.08, 0.0, 0.0)) * 0.5;
        clouds = smoothstep(0.4, 0.7, clouds);

        // Color palettes based on terrain
        vec3 oceanColor = planetColor * vec3(0.3, 0.5, 0.8);
        vec3 landColor = planetColor * vec3(0.8, 1.0, 0.7);
        vec3 mountainColor = planetColor * vec3(0.6, 0.8, 0.4);

        // Mix terrain colors
        vec3 surfaceColor = mix(oceanColor, landColor, terrain);
        surfaceColor = mix(surfaceColor, mountainColor, mountains * terrain);

        // Add regional variation
        surfaceColor *= (0.45 + regions * 0.9);

        // Add cloud layer
        vec3 cloudColor = vec3(1.0, 1.0, 1.0);
        surfaceColor = mix(surfaceColor, cloudColor, clouds * 0.2);

        // Polar ice caps (based on Y position for seamless coverage)
        float polarCap = smoothstep(0.9, 0.95, abs(normalize(vPosition).y));
        vec3 iceColor = vec3(0.9, 0.95, 1.0);
        //surfaceColor = mix(surfaceColor, iceColor, polarCap);

        // Enhanced specular on water and ice
        float waterSpec = (1.0 - terrain) * spec * 0.8;
        float iceSpec = polarCap * spec * 0.6;
        vec3 specularColor = vec3(1.0) * (waterSpec + iceSpec);

        // Rim lighting for atmosphere
        float rim = 1.0 - max(dot(viewDir, normal), 0.0);
        rim = pow(rim, 4.0);
        vec3 atmosphereGlow = atmosphereColor * rim * atmosphereIntensity;

        // Ambient light with color variation
        vec3 ambient = surfaceColor * 0.2;

        // Combine lighting
        vec3 diffuse = surfaceColor * diff;

        vec3 finalColor = ambient + diffuse + specularColor + atmosphereGlow;

        // Add atmospheric scattering in shadowed areas
        float shadow = 1.0 - diff;
        finalColor += atmosphereColor * shadow * 0.15;

        // Subtle color grading
        finalColor = pow(finalColor, vec3(1.5)); // Slight contrast boost

        gl_FragColor = vec4(finalColor, 1.0);
    }
`;

// Create planet material
function createPlanetMaterial(color, atmosphereColor = null) {
    // If no atmosphere color provided, derive from planet color
    if (!atmosphereColor) {
        const c = new THREE.Color(color);
        atmosphereColor = new THREE.Color(
            Math.min(c.r + 0.2, 1.0),
            Math.min(c.g + 0.3, 1.0),
            Math.min(c.b + 0.4, 1.0)
        );
    }

    return new THREE.ShaderMaterial({
        vertexShader: planetVertexShader,
        fragmentShader: planetFragmentShader,
        uniforms: {
            planetColor: { value: new THREE.Color(color) },
            lightPosition: { value: new THREE.Vector3(0, 0, 0) }, // Will be updated
            time: { value: 0 },
            atmosphereColor: { value: atmosphereColor },
            atmosphereIntensity: { value: 1.0 }
        },
        lights: false
    });
}
