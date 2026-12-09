import { Link, NavLink } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../app/hooks";
import { logout } from "../features/auth/authSlice";

export default function Navbar() {
  const dispatch = useAppDispatch();
  const { user, status } = useAppSelector((state) => state.auth);
  const itemCount = useAppSelector((state) => state.cart.itemCount);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm hover:underline ${isActive ? "font-semibold" : ""}`;

  return (
    <header className="border-b border-line bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="text-xl font-bold tracking-tight">
          Shop
        </Link>

        <div className="flex items-center gap-6">
          <NavLink to="/" end className={linkClass}>
            Products
          </NavLink>

          {status === "ready" &&
            (user ? (
              <>
                <NavLink to="/cart" className={linkClass} aria-label={`Cart, ${itemCount} items`}>
                  Cart
                  {itemCount > 0 && (
                    <span className="ml-1.5 rounded-full bg-brand px-2 py-0.5 text-xs font-medium text-white">
                      {itemCount}
                    </span>
                  )}
                </NavLink>
                {user.role === "ADMIN" && (
                  <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
                    Admin
                  </span>
                )}
                <span className="hidden text-sm text-muted sm:inline">{user.name}</span>
                <button onClick={() => dispatch(logout())} className="btn-outline">
                  Logout
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login" className={linkClass}>
                  Login
                </NavLink>
                <Link to="/register" className="btn-primary">
                  Register
                </Link>
              </>
            ))}
        </div>
      </nav>
    </header>
  );
}