"use client"

import { BOARD_TILES } from "@/lib/board-tiles"

export default function TilesPage() {
  const sortedTiles = [...BOARD_TILES].sort((a, b) => a.tileNumber - b.tileNumber)

  return (
    <div className="min-h-screen w-full bg-slate-100 text-slate-900">
      <div className="mx-auto max-w-4xl px-4 py-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold uppercase tracking-wide">Python City Tiles</h1>
          <p className="text-sm text-slate-600">
            Complete list of tiles rendered vertically for a quick audit. Tile numbers are stable and
            reusable across sessions.
          </p>
        </header>

        <div className="space-y-4">
          {sortedTiles.map((tile) => (
            <article
              key={tile.tileNumber}
              className="rounded-lg border-4 border-slate-900 bg-white shadow-[6px_6px_0px_rgba(15,23,42,0.5)]"
            >
              <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                    Tile #{tile.tileNumber}
                  </p>
                  <h2 className="text-xl font-black uppercase tracking-wide">{tile.name}</h2>
                  {tile.concept && <p className="text-sm text-slate-600">{tile.concept}</p>}
                </div>
                <div className="text-xs uppercase tracking-wide text-slate-700">
                  <p className="font-semibold">{tile.type}</p>
                  {tile.colorGroup && (
                    <p className="text-slate-500">Color: {tile.colorGroup.replace("-", " ")}</p>
                  )}
                </div>
              </div>
              <div className="grid gap-2 border-t border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex flex-wrap gap-3">
                  <span className="rounded bg-slate-900 px-2 py-1 text-xs font-bold uppercase tracking-wide text-white">
                    QR: tile:{tile.tileNumber}
                  </span>
                  {typeof tile.cost === "number" && (
                    <span className="rounded border border-slate-300 px-2 py-1 font-semibold text-emerald-600">
                      Cost ${tile.cost}
                    </span>
                  )}
                  {typeof tile.rent === "number" && (
                    <span className="rounded border border-slate-300 px-2 py-1 font-semibold text-rose-600">
                      Rent ${tile.rent}
                    </span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}


