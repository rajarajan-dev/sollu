import './global.css'
import { useFonts } from 'expo-font'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'

export default function App() {
  const [, error] = useFonts({ Inter_400Regular, Inter_600SemiBold })
  if (error) throw error
  return null
}
