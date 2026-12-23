import './App.css'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api'

function App() {
  return (
    <main className="app">
      <h1>Product Management</h1>
      <p>
        Client scaffold is running. API base URL:{' '}
        <code>{apiBaseUrl}</code>
      </p>
    </main>
  )
}

export default App
