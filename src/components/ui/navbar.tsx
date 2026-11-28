"use client"

import React from "react"
import { Link, NavLink, useLocation } from "react-router-dom"
import { Compass, Equal, LogOut, X } from "lucide-react"
import { Button } from "@/components/ui/liquid-glass-button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/src/lib/authContext"
import { useTripDraft } from "@/src/lib/tripDraft"

const menuItems = [
  { name: "Destinations", href: "/destinations" },
  { name: "Plan Trip", href: "/plan-trip" },
  { name: "Budget", href: "/budget" },
  { name: "My Trips", href: "/my-trips" },
  { name: "About", href: "/about" },
]

export const Header = () => {
  const [menuState, setMenuState] = React.useState(false)
  const [isScrolled, setIsScrolled] = React.useState(false)
  const location = useLocation()
  const { user, isAuthenticated, logout } = useAuth()
  const { count: tripDraftCount } = useTripDraft()

  const planTripLabel =
    tripDraftCount > 0 ? `Plan Trip (${tripDraftCount})` : "Plan My Trip"

  React.useEffect(() => {
    setMenuState(false)
  }, [location.pathname, location.search])

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  React.useEffect(() => {
    if (!menuState) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuState(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [menuState])

  return (
    <header>
      <nav
        aria-label="Primary navigation"
        data-state={menuState ? "active" : undefined}
        className="fixed top-0 left-0 z-40 w-full px-2 sm:px-3"
      >
        <div
          className={cn(
            "mx-auto mt-2 max-w-6xl rounded-2xl border border-transparent bg-ivory/90 px-4 backdrop-blur-md transition-all duration-300 sm:px-6 lg:px-10",
            isScrolled &&
              "max-w-5xl border-border-subtle bg-ivory/85 shadow-[var(--shadow-subtle)] backdrop-blur-lg lg:px-5"
          )}
        >
          <div className="relative flex flex-wrap items-center justify-between gap-4 py-2.5 lg:gap-0">
            {/* Brand + mobile toggle */}
            <div className="flex w-full items-center justify-between lg:w-auto">
              <Link
                to="/"
                aria-label="Odisha Explorer AI home"
                className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-forest hover:text-forest-hover transition-colors"
              >
                <span className="flex size-8 items-center justify-center rounded-lg bg-forest text-gold-soft shadow-xs">
                  <Compass className="size-4.5" aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-semibold tracking-tight text-forest sm:text-xl">
                  Odisha Explorer AI
                </span>
              </Link>

              <button
                type="button"
                onClick={() => setMenuState((prev) => !prev)}
                aria-expanded={menuState}
                aria-controls="header-mobile-menu"
                aria-label={menuState ? "Close Menu" : "Open Menu"}
                className="relative z-20 -m-2 -mr-2 inline-flex size-10 cursor-pointer items-center justify-center rounded-lg text-forest hover:bg-ivory-muted lg:hidden"
              >
                <Equal className="in-data-[state=active]:rotate-180 in-data-[state=active]:scale-0 in-data-[state=active]:opacity-0 m-auto size-6 duration-200" />
                <X className="in-data-[state=active]:rotate-0 in-data-[state=active]:scale-100 in-data-[state=active]:opacity-100 absolute inset-0 m-auto size-6 -rotate-180 scale-0 opacity-0 duration-200" />
              </button>
            </div>

            {/* Centered desktop navigation links */}
            <div className="absolute inset-0 m-auto hidden size-fit lg:block">
              <ul className="flex items-center gap-6 text-sm">
                {menuItems.map((item) => (
                  <li key={item.href}>
                    <NavLink
                      to={item.href}
                      className={({ isActive }) =>
                        cn(
                          "relative block whitespace-nowrap py-1 font-medium duration-150",
                          isActive
                            ? "text-forest after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-terracotta"
                            : "text-charcoal-muted hover:text-forest"
                        )
                      }
                    >
                      <span>{item.name}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right action buttons & collapsible mobile drawer */}
            <div
              id="header-mobile-menu"
              className="mb-4 hidden w-full flex-wrap items-center justify-end space-y-6 rounded-2xl border border-border-subtle bg-surface p-5 shadow-[var(--shadow-elevated)] in-data-[state=active]:block md:flex-nowrap lg:m-0 lg:flex lg:w-fit lg:gap-4 lg:space-y-0 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none lg:in-data-[state=active]:flex"
            >
              <div className="lg:hidden">
                <ul className="space-y-2 text-base">
                  <li>
                    <NavLink
                      to="/"
                      end
                      className={({ isActive }) =>
                        cn(
                          "flex min-h-10 items-center rounded-lg px-3 font-medium transition-colors",
                          isActive
                            ? "bg-ivory text-forest"
                            : "text-charcoal-muted hover:bg-ivory-muted hover:text-forest"
                        )
                      }
                    >
                      Home
                    </NavLink>
                  </li>
                  {menuItems.map((item) => (
                    <li key={item.href}>
                      <NavLink
                        to={item.href}
                        className={({ isActive }) =>
                          cn(
                            "flex min-h-10 items-center rounded-lg px-3 font-medium transition-colors",
                            isActive
                              ? "bg-ivory text-forest"
                              : "text-charcoal-muted hover:bg-ivory-muted hover:text-forest"
                          )
                        }
                      >
                        <span>{item.name}</span>
                      </NavLink>
                    </li>
                  ))}
                  <li>
                    <NavLink
                      to="/contact"
                      className={({ isActive }) =>
                        cn(
                          "flex min-h-10 items-center rounded-lg px-3 font-medium transition-colors",
                          isActive
                            ? "bg-ivory text-forest"
                            : "text-charcoal-muted hover:bg-ivory-muted hover:text-forest"
                        )
                      }
                    >
                      Contact
                    </NavLink>
                  </li>
                </ul>
              </div>

              <div className="flex w-full flex-col space-y-2.5 sm:flex-row sm:items-center sm:gap-2 sm:space-y-0 md:w-fit">
                {isAuthenticated && user ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setMenuState(false)
                        void logout()
                      }}
                      className="border-border-strong bg-surface text-charcoal hover:bg-ivory-muted hover:text-forest"
                    >
                      <LogOut className="size-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </Button>
                    <Button
                      asChild
                      size="sm"
                      className="bg-forest text-white hover:bg-forest-hover"
                    >
                      <Link to="/plan-trip">
                        <span>{planTripLabel}</span>
                      </Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="border-border-strong bg-surface text-charcoal hover:bg-ivory-muted hover:text-forest"
                    >
                      <Link to="/login">
                        <span>Login</span>
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="sm"
                      className={cn(
                        "bg-forest text-white hover:bg-forest-hover",
                        isScrolled && "lg:hidden"
                      )}
                    >
                      <Link to="/register">
                        <span>Sign Up</span>
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="sm"
                      className={cn(
                        "bg-forest text-white hover:bg-forest-hover",
                        isScrolled ? "lg:inline-flex" : "hidden"
                      )}
                    >
                      <Link to="/plan-trip">
                        <span>{planTripLabel}</span>
                      </Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>
    </header>
  )
}
