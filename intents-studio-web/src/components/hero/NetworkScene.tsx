import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'

const PEER_COUNT = 14

interface Peer {
  position: THREE.Vector3
  speed: number
  offset: number
  color: string
}

function usePeers(): Peer[] {
  return useMemo(() => {
    const colors = ['#a855f7', '#3b82f6', '#c084fc', '#60a5fa']
    return Array.from({ length: PEER_COUNT }, (_, i) => {
      const radius = 3.1 + Math.random() * 1.6
      const theta = (i / PEER_COUNT) * Math.PI * 2 + Math.random() * 0.35
      const phi = Math.acos(1 - 2 * ((i + 0.5) / PEER_COUNT)) - Math.PI / 2
      return {
        position: new THREE.Vector3(
          radius * Math.cos(theta) * Math.cos(phi),
          radius * Math.sin(phi) * 1.15,
          radius * Math.sin(theta) * Math.cos(phi),
        ),
        speed: 0.35 + Math.random() * 0.5,
        offset: Math.random(),
        color: colors[i % colors.length],
      }
    })
  }, [])
}

function Particle({ peer }: { peer: Peer }) {
  const ref = useRef<THREE.Mesh>(null)
  const origin = useMemo(() => new THREE.Vector3(0, 0, 0), [])

  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = (clock.getElapsedTime() * peer.speed + peer.offset) % 1
    ref.current.position.lerpVectors(origin, peer.position, t)
    const scale = Math.sin(t * Math.PI)
    ref.current.scale.setScalar(0.35 + scale * 0.5)
  })

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.055, 8, 8]} />
      <meshBasicMaterial color={peer.color} toneMapped={false} />
    </mesh>
  )
}

function PeerNode({ peer }: { peer: Peer }) {
  return (
    <mesh position={peer.position}>
      <sphereGeometry args={[0.11, 12, 12]} />
      <meshStandardMaterial color={peer.color} emissive={peer.color} emissiveIntensity={1.4} toneMapped={false} />
    </mesh>
  )
}

function Connections({ peers }: { peers: Peer[] }) {
  const geometry = useMemo(() => {
    const points: THREE.Vector3[] = []
    peers.forEach((peer) => {
      points.push(new THREE.Vector3(0, 0, 0), peer.position)
    })
    return new THREE.BufferGeometry().setFromPoints(points)
  }, [peers])

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#6d5b9e" transparent opacity={0.22} />
    </lineSegments>
  )
}

function CoreNode() {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.25
  })
  return (
    <mesh ref={ref}>
      <icosahedronGeometry args={[0.62, 1]} />
      <meshStandardMaterial
        color="#c084fc"
        emissive="#a855f7"
        emissiveIntensity={0.9}
        wireframe
        toneMapped={false}
      />
    </mesh>
  )
}

function Scene() {
  const groupRef = useRef<THREE.Group>(null)
  const peers = usePeers()
  const { pointer } = useThree()

  useFrame((_, delta) => {
    if (!groupRef.current) return
    groupRef.current.rotation.y += delta * 0.045
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, pointer.y * 0.15, 0.04)
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, -pointer.x * 0.08, 0.04)
  })

  return (
    <group ref={groupRef}>
      <CoreNode />
      <Connections peers={peers} />
      {peers.map((peer, i) => (
        <PeerNode key={i} peer={peer} />
      ))}
      {peers.map((peer, i) => (
        <Particle key={`p-${i}`} peer={peer} />
      ))}
    </group>
  )
}

export default function NetworkScene() {
  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      camera={{ position: [0, 0.4, 7.2], fov: 42 }}
    >
      <ambientLight intensity={0.4} />
      <pointLight position={[4, 4, 4]} intensity={40} color="#a855f7" />
      <pointLight position={[-4, -3, -2]} intensity={25} color="#3b82f6" />
      <Scene />
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.85} luminanceThreshold={0.15} luminanceSmoothing={0.4} mipmapBlur radius={0.6} />
      </EffectComposer>
    </Canvas>
  )
}
