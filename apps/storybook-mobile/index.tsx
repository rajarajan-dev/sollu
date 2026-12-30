import { view } from './.rnstorybook/storybook.requires'
import './global.css'
import { registerRootComponent } from 'expo'
import { useFonts } from 'expo-font'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'

const Storybook = view.getStorybookUI({ shouldPersistSelection: false })

function App() {
  const [ready, error] = useFonts({ Inter_400Regular, Inter_600SemiBold })
  if (error) throw error
  return ready ? <Storybook /> : null
}

registerRootComponent(App)
