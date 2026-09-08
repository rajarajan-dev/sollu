import { AdminPortalScreen } from './screens/AdminPortalScreen'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { DashboardScreen } from './screens/admin/DashboardScreen'
import { GenerateContentScreen } from './screens/admin/GenerateContentScreen'
import { ReviewQueueScreen } from './screens/admin/ReviewQueueScreen'
import { SettingsScreen } from './screens/admin/SettingsScreen'
import { UsersScreen } from './screens/admin/UsersScreen'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AdminPortalScreen />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardScreen />} />
          <Route path="generate-content" element={<GenerateContentScreen />} />
          <Route path="review-queue" element={<ReviewQueueScreen />} />
          <Route path="users" element={<UsersScreen />} />
          <Route path="settings" element={<SettingsScreen />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
