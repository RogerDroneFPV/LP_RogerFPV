/**
 * Só as peças do three.js que o drone usa. Importar o pacote inteiro (`import("three")`) impede o
 * empacotador de descartar o que não é usado; com nomes explícitos ele consegue enxugar o arquivo.
 */
export {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  BufferAttribute,
  Clock,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
export { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
