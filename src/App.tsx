import { lazy, Suspense } from 'react'
import { Link, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import Home from './pages/Home'

const Features = lazy(() => import('./pages/Features'))
const About = lazy(() => import('./pages/About'))
const Download = lazy(() => import('./pages/Download'))

export default function App() {
  return (
    <Layout>
      <Suspense
        fallback={
          <div className="route-loading" role="status">
            正在载入页面…
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/index.html" element={<Home />} />
          <Route path="/features" element={<Features />} />
          <Route path="/features/index.html" element={<Features />} />
          <Route path="/about" element={<About />} />
          <Route path="/about/index.html" element={<About />} />
          <Route path="/download" element={<Download />} />
          <Route path="/download/index.html" element={<Download />} />
          <Route
            path="*"
            element={
              <section className="not-found section-light">
                <div className="container">
                  <p className="eyebrow">404</p>
                  <h1>页面不存在。</h1>
                  <p>你访问的地址没有对应页面。</p>
                  <Link className="button button--dark" to="/">
                    返回首页
                  </Link>
                </div>
              </section>
            }
          />
        </Routes>
      </Suspense>
    </Layout>
  )
}
