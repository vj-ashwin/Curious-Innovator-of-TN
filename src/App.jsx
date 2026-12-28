import { BrowserRouter, Route, Routes } from 'react-router'
import { AuthProvider } from './auth.jsx'
import Layout from './components/Layout.jsx'
import { ContentProvider } from './content-context.jsx'
import About from './pages/About.jsx'
import Access from './pages/admin/Access.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import Apps from './pages/admin/Apps.jsx'
import Calendar from './pages/admin/Calendar.jsx'
import Codes from './pages/admin/Codes.jsx'
import Content from './pages/admin/Content.jsx'
import Inbox from './pages/admin/Inbox.jsx'
import Notes from './pages/admin/Notes.jsx'
import PrivateOnly from './pages/admin/PrivateOnly.jsx'
import Today from './pages/admin/Today.jsx'
import Todos from './pages/admin/Todos.jsx'
import Contact from './pages/Contact.jsx'
import Downloads from './pages/Downloads.jsx'
import Home from './pages/Home.jsx'
import Intro from './pages/Intro.jsx'
import NotFound from './pages/NotFound.jsx'
import Projects from './pages/Projects.jsx'

export default function App() {
  return (
    <AuthProvider>
      <ContentProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Intro />} />
              <Route path="home" element={<Home />} />
              <Route path="projects" element={<Projects />} />
              <Route path="downloads" element={<Downloads />} />
              <Route path="about" element={<About />} />
              <Route path="contact" element={<Contact />} />
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<Today />} />
                <Route path="content" element={<Content />} />
                <Route path="apps" element={<Apps />} />
                <Route path="inbox" element={<Inbox />} />
                <Route element={<PrivateOnly />}>
                  <Route path="notes" element={<Notes />} />
                  <Route path="codes" element={<Codes />} />
                  <Route path="todos" element={<Todos />} />
                  <Route path="calendar" element={<Calendar />} />
                </Route>
                <Route path="access" element={<Access />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ContentProvider>
    </AuthProvider>
  )
}
