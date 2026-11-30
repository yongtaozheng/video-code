// The backdrop and its reflection use the same directional sky and mountain functions.
const landscapeVertex = `
varying vec2 screenPoint;
void main() {
  screenPoint = position.xy;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`;

const landscapeFragment = `
varying vec2 screenPoint;
uniform mat4 cameraWorld;
uniform mat4 inverseProjection;
uniform float time;
uniform float dusk;
uniform vec3 ripples[8];

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
    mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float clouds(vec2 p) {
  return 0.57*noise(p) + 0.26*noise(p*2.08+8.0)
    + 0.12*noise(p*4.12-4.0) + 0.05*noise(p*8.26);
}
vec3 sunDirection() {
  return normalize(vec3(0.152, mix(0.123, 0.015, dusk), -1.0));
}
vec3 sky(vec3 ray, bool reflected) {
  float altitude = max(ray.y, 0.0);
  vec3 sun = sunDirection();
  float solarDistance = length(ray-sun);
  float afterglow = exp(-length(vec2((ray.x-sun.x)*2.3, (altitude-.055)*7.5)));
  vec3 zenith = mix(vec3(.15,.22,.46), vec3(.056,.081,.165), dusk);
  vec3 violet = mix(vec3(.52,.22,.48), vec3(.22,.13,.32), dusk);
  vec3 rose = mix(vec3(.99,.34,.42), vec3(.55,.17,.31), dusk);
  vec3 amber = mix(vec3(.99,.58,.31), vec3(.77,.27,.19), dusk);
  vec3 color = mix(amber, rose, smoothstep(.025,.175,altitude));
  color = mix(color, violet, smoothstep(.11,.33,altitude));
  color = mix(color, zenith, smoothstep(.23,.53,altitude));
  color = mix(color, vec3(1.0,.80,.46), afterglow*(.77-.33*dusk));
  color += vec3(.43,.24,.079)*exp(-solarDistance*24.0);

  // Perspective compresses the lower cloud banks to fine strokes at the horizon.
  vec2 bank = vec2(ray.x*7.0, log(.09 + altitude)*7.1);
  bank.x += bank.y*.20 - time*.018;
  float form = clouds(bank);
  float ribbon = clouds(vec2(ray.x*4.0 + altitude*9.0, altitude*22.0)+vec2(16.2,7.3));
  float gate = smoothstep(.018,.059,altitude) * (1.0-.39*smoothstep(.34,.59,altitude));
  float mass = form + (ribbon-.50)*.25;
  float density = smoothstep(.42,.67,mass) * gate;
  float underside = smoothstep(-.035,.15,form-clouds(bank-vec2(.06,.26)));
  float thinEdge = smoothstep(.42,.54,mass) * (1.0-smoothstep(.54,.69,mass));
  float warm = clamp(afterglow*1.15 + .35*(1.0-smoothstep(.08,.28,altitude)),0.0,1.0);
  vec3 cloud = mix(vec3(.25,.18,.39), vec3(.12,.10,.24), dusk);
  vec3 rim = mix(vec3(1.0,.32,.54), vec3(1.0,.70,.38), warm);
  color = mix(color, mix(cloud,rim,underside*.90), density*.94);
  color = mix(color,rim,thinEdge*underside*gate*(.48-.16*dusk));

  // High, wind-swept cirrus splits the indigo into fine coral streaks.
  vec2 wisps = vec2(ray.x*4.1 - time*.022, altitude*39.0+ray.x*7.2);
  float cirrus = clouds(wisps+vec2(noise(wisps*.29)*1.5,0.0));
  float feathering = smoothstep(.57,.75,cirrus) * smoothstep(.16,.29,altitude);
  color = mix(color, mix(vec3(.89,.32,.54),vec3(1.0,.61,.45),warm), feathering*.59);

  float disc = 1.0 - smoothstep(.022, reflected ? .036 : .0245, solarDistance);
  color = mix(color, vec3(1.0,.96,.76), disc*(1.0-.53*density));
  return color;
}
float ridge(float x, float seed) {
  return .60*noise(vec2(x,seed)) + .26*noise(vec2(x*2.23,seed+1.0))
    + .10*noise(vec2(x*5.2,seed)) + .04*noise(vec2(x*11.0,seed-1.0));
}
vec3 shoreline(vec3 color, vec3 ray, vec3 eye, float depth, float seed,
    float height, float side, vec3 ink) {
  float travel = (-depth-eye.z)/min(-.025,ray.z);
  float x = (eye.x + ray.x*travel)/depth;
  float y = (eye.y + ray.y*travel)/depth;
  float profile = ridge(x*(3.2+seed*.08)+seed,seed);
  float opening = mix(.18,1.0,smoothstep(.05,.72,x*side+.13));
  float crest = (profile*.8+.10)*height*opening;
  float aa = .00085;
  float silhouette = (1.0-smoothstep(crest-aa,crest+aa,y)) * smoothstep(-aa,aa,y);
  float haze = exp(-max(y,0.0)*30.0);
  vec3 pigment = mix(ink, color, .13+haze*.25);
  pigment += .017*vec3(1.0,.6,.5)*(noise(vec2(x*42.0,y*95.0))-0.5);
  return mix(color,pigment,silhouette);
}
vec3 landscape(vec3 ray, vec3 eye, bool reflected) {
  vec3 color = sky(ray, reflected);
  float shade = 1.0-dusk*.54;
  color = shoreline(color,ray,eye,510.0,3.4,.12,1.0,vec3(.59,.48,.55)*shade);
  color = shoreline(color,ray,eye,340.0,8.2,.139,-1.0,vec3(.41,.38,.49)*shade);
  color = shoreline(color,ray,eye,230.0,16.4,.095,1.0,vec3(.30,.32,.42)*shade);
  color = shoreline(color,ray,eye,136.0,23.1,.085,-1.0,vec3(.22,.26,.35)*shade);
  return color;
}
void main() {
  vec4 projected = inverseProjection * vec4(screenPoint, 1.0, 1.0);
  vec3 ray = normalize(mat3(cameraWorld) * projected.xyz);
  vec3 eye = cameraWorld[3].xyz;
  vec3 color;
  if (ray.y >= 0.0) {
    color = landscape(ray,eye,false);
  } else {
    float travel = eye.y/max(.00015,-ray.y);
    vec2 point = eye.xz + ray.xz*travel;
    vec2 detail = point * vec2(1.5,8.0);
    float broadWave = sin(point.y*3.2 + point.x*.72 + time*1.22);
    float capillary = noise(detail+vec2(-time*.16,time*.65));
    float visibleWave = 1.0-smoothstep(9.0,94.0,travel);
    float wake = 0.0;
    vec2 normal = vec2((capillary-.5)*.018,broadWave*.008+(capillary-.5)*.014)
      * (.19+.81*visibleWave);
    for (int i = 0; i < 8; ++i) {
      float age = time-ripples[i].z;
      vec2 offset = point-ripples[i].xy;
      float distanceToRipple = length(offset);
      float wave = distanceToRipple-age*2.05;
      float envelope = exp(-abs(wave)*4.1) * (1.0-smoothstep(.08,3.6,age));
      float ring = cos(wave*19.0)*envelope;
      normal += .029*ring*offset/max(.01,distanceToRipple);
      wake += .075*max(0.0,ring)*smoothstep(.02,.13,age);
    }
    vec3 reflected = normalize(vec3(ray.x + normal.x, max(.00015,-ray.y + normal.y), ray.z));
    vec3 mirrorEye = vec3(eye.x,-eye.y,eye.z);
    color = landscape(reflected,mirrorEye,true);
    vec3 ink = mix(vec3(.22,.29,.39), vec3(.09,.13,.22), dusk);
    // Blend out fine water detail where the lake meets the distant shore.
    float shoreMist = 1.0-smoothstep(.0,.007,-ray.y);
    color = mix(color, mix(vec3(.29,.27,.34),vec3(.13,.14,.22),dusk), shoreMist*.62);
    float fresnel = pow(1.0+ray.y,5.0);
    color = mix(ink,color,.34+.61*fresnel);
    float glitterWidth = .033 + travel*.00064;
    float azimuth = abs(ray.x-sunDirection().x + normal.x*5.5);
    float lightPath = (1.0-smoothstep(.006,glitterWidth,azimuth));
    float flecks = smoothstep(.55,.82,capillary+.17*broadWave);
    color += vec3(.68,.34,.11) * lightPath * flecks * (.2+.57*visibleWave) * (1.0-dusk*.63);
    color += vec3(.13,.15,.18)*(capillary-.5)*visibleWave + wake*vec3(1.0,.68,.48);
  }
  float grain = hash(gl_FragCoord.xy) - .5;
  gl_FragColor = vec4(color+grain*.035,1.0);
}
`;
