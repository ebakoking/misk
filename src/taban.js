// İlk yüklenen modül: three.js yükleyicileri (doku, glTF, draco) yayın tabanına göre çözülsün.
// Diğer modüller içe aktarılırken önden yükleme yaptığı için bu ayar her şeyden önce yapılmalı.
import * as THREE from 'three'
import { yol } from './yol'
THREE.DefaultLoadingManager.setURLModifier(yol)
