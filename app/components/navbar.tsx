"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();
  
  const isActive = (path: string) => {
    return pathname === path ? "bg-blue-100 text-blue-700" : "text-gray-700 hover:bg-gray-100";
  };
  
  return (
    <nav className="bg-white border-b border-gray-200 px-4 py-2.5">
      <div className="flex flex-wrap justify-between items-center">
        <Link href="/" className="flex items-center">
          <span className="self-center text-xl font-semibold whitespace-nowrap">
            Next.js App
          </span>
        </Link>
        
        <div className="flex space-x-2">
          <Link 
            href="/"
            className={`px-4 py-2 rounded-lg ${isActive("/")}`}
          >
            Todo App
          </Link>
          <Link 
            href="/generate"
            className={`px-4 py-2 rounded-lg ${isActive("/generate")}`}
          >
            Image Generator
          </Link>
          <Link 
            href="/image-chat"
            className={`px-4 py-2 rounded-lg ${isActive("/image-chat")}`}
          >
            Image Chat
          </Link>
        </div>
      </div>
    </nav>
  );
}
