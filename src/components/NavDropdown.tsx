"use client";
import React from 'react'
import { ModeToggle } from './modeToggle'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import Link from 'next/link';
import { Settings, FlaskConical, CreditCard, Package, LogOut } from "lucide-react"
import type { CodeArenaSession } from "@/context/AuthProvider";
import StopwatchControl from "./StopwatchControl";
import ActivityStreak from "./ActivityStreak";
import NotificationsControl from "./NotificationsControl";

interface NavDropdownPropsType {
    session: CodeArenaSession | null,
    signOut: () => Promise<void>,
    theme: string | undefined
}

export default function NavDropdown({ session, signOut, theme }: NavDropdownPropsType) {

    return (
        <div className="flex max-w-full flex-wrap items-center justify-end gap-1">
            <ActivityStreak session={session} />
            <StopwatchControl />
            {session && <NotificationsControl session={session} />}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button type="button" aria-label="Open profile menu" className="size-9 overflow-hidden rounded-full border-2 border-amber-400/60 bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 hover:scale-105 transition-transform">
                        <img src={session?.user.avatar} alt="" className="w-full h-full object-cover" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-[18rem] bg-[#111115] border border-zinc-800 text-zinc-100 shadow-2xl" align="end">
                    <DropdownMenuLabel>
                        <Link href={`/dashboard/${session?.user._id}`}>
                            <div className="flex items-center gap-4 my-2">
                                <div className="w-14 h-14 rounded-full overflow-hidden border border-amber-400/40">
                                    <img src={session?.user.avatar} alt="" className="w-full h-full object-cover" />
                                </div>
                                <div className="w-[70%] relative">
                                    <h2 className="text-lg font-semibold truncate w-full text-white">{session?.user.username}</h2>
                                    {session?.user.userType === "admin" &&  <span className="inline-block px-2 py-0.5 mt-1 rounded text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">ADMIN</span>
                                    }

                                    <p className="w-full text-xs leading-4 text-amber-400/80 mt-1">Ready to solve challenges!</p>
                                </div>
                            </div>
                        </Link>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className="bg-zinc-800" />
                    <DropdownMenuGroup>
                        <DropdownMenuItem className='cursor-pointer hover:bg-zinc-800/60 hover:text-amber-300'>
                            <FlaskConical className='resize-custom w-4 mr-2 text-amber-400' /> Try New Features
                        </DropdownMenuItem>
                        <DropdownMenuItem className='cursor-pointer hover:bg-zinc-800/60 hover:text-amber-300'>
                            <CreditCard className='resize-custom w-4 mr-2 text-amber-400' /> Billing
                        </DropdownMenuItem>
                        <DropdownMenuItem className='cursor-pointer hover:bg-zinc-800/60 hover:text-amber-300'>
                            <Settings className='resize-custom w-4 mr-2 text-amber-400' /> Settings
                        </DropdownMenuItem>
                        <DropdownMenuItem className='cursor-pointer hover:bg-zinc-800/60 hover:text-amber-300'>
                            <Package className='resize-custom w-4 mr-2 text-amber-400' /> Orders
                        </DropdownMenuItem>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator className="bg-zinc-800" />
                    <div className='p-2 flex gap-3 items-center text-sm text-zinc-300'><ModeToggle /> {theme && theme[0].toUpperCase() + theme?.slice(1)}</div>
                    <DropdownMenuSeparator className="bg-zinc-800" />
                    <DropdownMenuItem onClick={() => signOut()} className='text-sm cursor-pointer text-red-400 hover:bg-red-500/10 hover:text-red-300'>
                        <LogOut className='resize-custom w-4 mr-2' /> Sign out
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    )
}
