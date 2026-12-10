"use client";
import { useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { parseCarriers } from "../lib/parseCarriers";
import { parseAsrOrder } from "../lib/parseAsrOrder";
import { useVinDecoder } from "../hooks/useVinDecoder";
import { useWarehouses } from "../hooks/useWarehouses";
import { ModeToggle } from "./ModeToggle";
import { VehicleSection } from "./VehicleSection";
import { DetailsSection } from "./DetailsSection";
import { CarriersSection } from "./CarriersSection";
import { OutputBlock } from "./OutputBlock";
import { OrderSummary } from "./OrderSummary";
import { ZipFinder } from "./ZipFinder";
import { card, input } from "./styles";
import type { OfferMode } from "../types";
import { Step } from "@/features/ui/Step";

export function OfferForm() {
    const vind = useVinDecoder();
    const { warehouses, add, remove } = useWarehouses();

    const searchParams = useSearchParams();
    const [mode, setMode] = useState<OfferMode>(
        searchParams.get("mode") === "international" ? "international" : "domestic",
    );
    const [lot, setLot] = useState("");
    const [pickup, setPickup] = useState("");
    const [delivery, setDelivery] = useState("");
    const [price, setPrice] = useState("");
    const [raw, setRaw] = useState("");
    const [notes, setNotes] = useState("");
    const [extraInfo, setExtraInfo] = useState("");
    const [warehouseId, setWarehouseId] = useState("");
    const [nonDrivable, setNonDrivable] = useState(false);
    const [sublot, setSublot] = useState("");
    const [copied, setCopied] = useState<string | null>(null);
    const [called, setCalled] = useState<Set<string>>(new Set());
    const [callResults, setCallResults] = useState<Record<string, string>>({});
    const [asrText, setAsrText] = useState("");
    const [editing, setEditing] = useState(false);
    const [showDrivers, setShowDrivers] = useState(false);

    const savedOffers = useRef<Set<string>>(new Set());

    const carriers = useMemo(() => parseCarriers(raw), [raw]);
    const phones = carriers.map((c) => c.phone).filter(Boolean).join("\n ");
    const selectedWarehouse = warehouses.find((w) => w.id === warehouseId);
    const showDetails = editing || mode === "international";

    const destination =
        mode === "international"
            ? selectedWarehouse
                ? `${selectedWarehouse.code} ${selectedWarehouse.address}`
                : ""
            : delivery;

    const note = carriers.length
        ? "Offered to:\n" +
          carriers
              .map((c) => {
                  const r = callResults[c.phone]?.trim();
                  return `${c.companyName} ${c.phone}${r ? ` - ${r}` : ""}`;
              })
              .join("\n")
        : "";

    const message =
        `Hello, it is AutoBidMaster.\n` +
        `Can you pick up ${vind.vehicle || "___"}?\n\n` +
        `From: ${pickup || "___"}\n` +
        `To: ${destination || "___"}\n` +
        `Payment: $${price || "___"} ACH\n` +
        (lot.trim() ? `Lot#: ${lot.trim()}\n` : "") +
        (nonDrivable ? `Condition: Non-Drivable\n` : "") +
        (sublot.trim() ? `Sublot: ${sublot.trim()}\n` : "") +
        (extraInfo.trim() ? `\nAdditional information about the vehicle: ${extraInfo.trim()}` : "");

    const offerComplete =
        vind.vin.trim().length > 0 &&
        vind.vehicle.trim().length > 0 &&
        pickup.trim().length > 0 &&
        destination.trim().length > 0 &&
        price.trim().length > 0 &&
        note.length > 0;

    function applyAsr(text: string) {
        setAsrText(text);
        const parsed = parseAsrOrder(text);
        if (parsed.vin) {
            vind.setVin(parsed.vin);
            vind.decodeVin(parsed.vin);
        }
        if (parsed.lot) setLot(parsed.lot);
        if (parsed.price) setPrice(parsed.price);
        if (parsed.origin) setPickup(parsed.origin);
        if (parsed.destination) setDelivery(parsed.destination);
        if (parsed.nonDrivable !== null) setNonDrivable(parsed.nonDrivable);
        setSublot(parsed.sublot);
    }

    async function saveOffer() {
        const vin = vind.vin.trim().toUpperCase();
        const saveKey = `${vin}|${carriers.map((c) => c.phone).sort().join(",")}`;
        if (savedOffers.current.has(saveKey)) return;
        savedOffers.current.add(saveKey);
        try {
            await fetch("/api/offers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    vin,
                    make: vind.make,
                    model: vind.model,
                    year: vind.year,
                    price,
                    lotNumber: lot,
                    pickupPlace: pickup,
                    deliveryPlace: destination,
                    recipients: carriers.map((c) => ({ companyName: c.companyName, phone: c.phone })),
                }),
            });
        } catch {}
    }

    async function copy(key: string, text: string) {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(key);
            setTimeout(() => setCopied((k) => (k === key ? null : k)), 1500);
        } catch {}
        if (key === "msg" || key === "note") trackOffer();
    }

    function trackOffer() {
        if (offerComplete) saveOffer();
    }

    function resetAll() {
        vind.reset();
        setLot(""); setPickup(""); setDelivery(""); setPrice(""); setRaw("");
        setAsrText("");
        setExtraInfo("");
        setNonDrivable(false);
        setSublot("");
        setCalled(new Set());
        setCallResults({});
        setEditing(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function deleteWarehouse(id: string) {
        if (!confirm("Delete this warehouse?")) return;
        if (warehouseId === id) setWarehouseId("");
        await remove(id);
    }

    return (
        <div className="bg-gray-100 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
            <main className="mx-auto max-w-[96rem] px-4 py-5">
                <div className="grid items-start gap-6 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
                    <Step n={1} title="Order" right={<ModeToggle mode={mode} onChange={setMode} />}>
                        {mode === "domestic" && (
                            <section className={card}>
                                <textarea
                                    value={asrText}
                                    onChange={(e) => applyAsr(e.target.value)}
                                    onFocus={(e) => e.target.select()}
                                    className={input + " h-24 resize-y font-mono text-xs"}
                                    placeholder="Click here and Ctrl+V the order row from ACP"
                                />
                            </section>
                        )}

                        <OrderSummary
                            vehicle={vind.vehicle}
                            vin={vind.vin}
                            lot={lot}
                            pickup={pickup}
                            destination={destination}
                            price={price}
                            nonDrivable={nonDrivable}
                            setNonDrivable={setNonDrivable}
                            sublot={sublot}
                            setSublot={setSublot}
                            editing={showDetails}
                            onToggleEdit={() => setEditing((v) => !v)}
                        />

                        {showDetails && (
                            <>
                                <VehicleSection
                                    vin={vind.vin}
                                    setVin={vind.setVin}
                                    year={vind.year}
                                    make={vind.make}
                                    model={vind.model}
                                    decoding={vind.decoding}
                                    decodeError={vind.decodeError}
                                    vehicle={vind.vehicle}
                                    onDecode={() => vind.decodeVin()}
                                />
                                <DetailsSection
                                    mode={mode}
                                    lot={lot} setLot={setLot}
                                    extraInfo={extraInfo} setExtraInfo={setExtraInfo}
                                    notes={notes} setNotes={setNotes}
                                    pickup={pickup} setPickup={setPickup}
                                    delivery={delivery} setDelivery={setDelivery}
                                    price={price} setPrice={setPrice}
                                    warehouses={warehouses}
                                    warehouseId={warehouseId}
                                    setWarehouseId={setWarehouseId}
                                    selectedWarehouse={selectedWarehouse}
                                    onAddWarehouse={add}
                                    onDeleteWarehouse={deleteWarehouse}
                                />
                            </>
                        )}
                    </Step>

                    <Step
                        n={2}
                        title="Carriers"
                        right={
                            <button
                                onClick={() => setShowDrivers(true)}
                                className="whitespace-nowrap rounded-lg border border-teal-600 px-3 py-2 text-sm font-semibold text-teal-600 hover:bg-teal-50 dark:border-teal-500 dark:text-teal-400 dark:hover:bg-teal-950"
                            >
                                No carriers? Find drivers
                            </button>
                        }
                    >
                        <CarriersSection
                            raw={raw}
                            setRaw={setRaw}
                            carriers={carriers}
                            message={message}
                            onActivity={trackOffer}
                            called={called}
                            results={callResults}
                            onCall={(phone) => setCalled((s) => new Set(s).add(phone))}
                            onResult={(phone, text) => setCallResults((r) => ({ ...r, [phone]: text }))}
                            phones={phones}
                            onCopyPhones={() => copy("phones", phones)}
                            copiedPhones={copied === "phones"}
                        />
                    </Step>

                    <div className="lg:col-span-2 xl:sticky xl:top-5 xl:col-span-1">
                        <Step n={3} title="Finish">
                            <section className={card + " space-y-4"}>
                                {note ? (
                                    <OutputBlock label="ACP Note" text={note} keyName="note" copied={copied} onCopy={copy} />
                                ) : (
                                    <p className="text-sm text-gray-400 dark:text-gray-500">ACP Note appears after you paste carriers.</p>
                                )}
                                <OutputBlock label="Driver Message" text={message} keyName="msg" copied={copied} onCopy={copy} />
                            </section>
                            <button
                                onClick={resetAll}
                                className="w-full rounded-xl border-2 border-dashed border-gray-300 py-3 text-sm font-semibold text-gray-600 hover:border-teal-500 hover:text-teal-600 dark:border-gray-700 dark:text-gray-300 dark:hover:border-teal-500 dark:hover:text-teal-400"
                            >
                                New Offer
                            </button>
                        </Step>
                    </div>
                </div>
            </main>

            {(
                <div className={showDrivers ? "" : "hidden"}>
                    <div className="fixed inset-0 z-30 bg-black/30" onClick={() => setShowDrivers(false)} />
                    <aside className="fixed inset-y-0 right-0 z-40 w-full max-w-md overflow-y-auto bg-white p-4 shadow-xl dark:bg-gray-900">
                        <div className="mb-3 flex items-center justify-between">
                            <h2 className="text-base font-semibold">Find drivers</h2>
                            <button
                                onClick={() => setShowDrivers(false)}
                                aria-label="Close"
                                className="rounded-lg px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                            >
                                ✕
                            </button>
                        </div>
                        <ZipFinder pickup={pickup} delivery={destination} />
                    </aside>
                </div>
            )}
        </div>
    );
}
