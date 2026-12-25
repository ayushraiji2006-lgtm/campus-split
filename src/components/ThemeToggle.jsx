import { useEffect, useState } from 'react'

function getSavedTheme() {
  return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'
}

function ThemeToggle() {
  const [theme, setTheme] = useState(getSavedTheme)

  useEffect(() => {
    function handleThemeChange(event) {
      if (event.detail === 'dark' || event.detail === 'light') {
        setTheme(event.detail)
      }
    }

    window.addEventListener('campus-split-theme-change', handleThemeChange)

    return () => {
      window.removeEventListener(
        'campus-split-theme-change',
        handleThemeChange
      )
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('theme', theme)
  }, [theme])

  function toggleTheme() {
    setTheme((currentTheme) =>
      currentTheme === 'dark' ? 'light' : 'dark'
    )
  }

  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className="fixed right-4 top-4 z-50 flex h-11 w-11 items-center justify-center rounded-full bg-white text-lg shadow-md transition hover:scale-105 dark:bg-gray-700"
    >
      {isDark ? '☀️' : '🌙'}
    </button>
  )
}

export default ThemeToggle