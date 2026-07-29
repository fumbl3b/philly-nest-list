"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  ExternalLink,
  Filter,
  Heart,
  KeyRound,
  LayoutGrid,
  List,
  LoaderCircle,
  LogOut,
  Map as MapIcon,
  MapPin,
  Images,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  TrainFront,
  Users,
  WashingMachine,
  X,
} from "lucide-react";
import { apartments } from "@/lib/apartments";

const emptyFilters = {
  query: "",
  maxRent: 3000,
  layout: "All",
  propertyType: "All",
  neighborhood: "All",
  availableNow: false,
  laundry: false,
  parking: false,
};

function propertyType(apartment) {
  return apartment.propertyType || "Managed building";
}

function propertyTypeFilterValue(apartment) {
  const type = propertyType(apartment);
  return type === "House" || type === "Townhouse"
    ? "House / townhouse"
    : type;
}

function currency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function squareFeet(value) {
  return value ? `${value} sq ft` : "Size not listed";
}

function listingImages(apartment) {
  if (!apartment) return [];
  return apartment.images?.length ? apartment.images : [apartment.image];
}

function getClientId() {
  let id = localStorage.getItem("philly-nest-client");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("philly-nest-client", id);
  }
  return id;
}

function LoginScreen({ onAuthenticated }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const payload = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(payload.error || "Could not unlock the list.");
      return;
    }
    onAuthenticated();
  }

  return (
    <main className="login-page">
      <div className="login-photo" aria-hidden="true" />
      <section className="login-panel">
        <div className="brand">
          <span className="brand-mark">
            <Building2 size={20} />
          </span>
          <span>Philly Nest List</span>
        </div>
        <div className="login-copy">
          <span className="eyebrow">Private rental shortlist</span>
          <h1>A better way to pick the next place.</h1>
          <p>
            Enter the shared password to browse, rank, and vote on
            Philadelphia-area rentals.
          </p>
        </div>
        <form className="login-form" onSubmit={submit}>
          <label htmlFor="password">Shared password</label>
          <div className="password-field">
            <KeyRound size={18} />
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter password"
              autoFocus
            />
          </div>
          {error && <p className="form-error">{error}</p>}
          <button className="primary-button" disabled={loading || !password}>
            {loading ? (
              <LoaderCircle className="spin" size={18} />
            ) : (
              <ArrowUpRight size={18} />
            )}
            Open the shortlist
          </button>
        </form>
        <p className="login-footnote">
          Availability was last checked July 29, 2026. Always confirm pricing
          with the property.
        </p>
      </section>
    </main>
  );
}

function ScoreRing({ score }) {
  const degrees = Math.round((score / 10) * 360);
  return (
    <div
      className="score-ring"
      style={{ "--score-angle": `${degrees}deg` }}
      aria-label={`Nest score ${score} out of 10`}
    >
      <span>{score.toFixed(1)}</span>
    </div>
  );
}

function VoteButton({ state, active, loading, onClick }) {
  return (
    <button
      className={`vote-button ${active ? "active" : ""}`}
      onClick={onClick}
      disabled={loading}
      title="Vote for this rental"
    >
      {loading ? (
        <LoaderCircle className="spin" size={17} />
      ) : (
        <Heart size={17} fill={active ? "currentColor" : "none"} />
      )}
      <span>{state?.count || 0}</span>
    </button>
  );
}

function ApartmentCard({
  apartment,
  rank,
  vote,
  hasVoted,
  voting,
  onVote,
  onOpen,
}) {
  const images = listingImages(apartment);

  return (
    <article className="apartment-card">
      <button className="card-image" onClick={onOpen}>
        <img
          src={apartment.image}
          alt={`${apartment.name} property`}
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
        <span className="rank-badge">#{rank}</span>
        {images.length > 1 && (
          <span className="photo-count">
            <Images size={13} /> {images.length}
          </span>
        )}
        <span className="image-credit">{apartment.imageCredit}</span>
      </button>
      <div className="card-body">
        <div className="card-title-row">
          <div>
            <p className="neighborhood">
              {apartment.neighborhood} / {propertyType(apartment)}
            </p>
            <h3>{apartment.name}</h3>
          </div>
          <ScoreRing score={apartment.score} />
        </div>
        <div className="rent-row">
          <strong>{currency(apartment.rent)}</strong>
          <span>/mo</span>
          <i />
          <span>{apartment.layout}</span>
          <i />
          <span>{squareFeet(apartment.sqft)}</span>
        </div>
        <p className="availability">
          <span className={apartment.availableNow ? "live" : ""} />
          {apartment.available}
        </p>
        <div className="tag-row">
          {apartment.tags.slice(0, 3).map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>
        <div className="card-footer">
          <button className="details-button" onClick={onOpen}>
            View details <ChevronRight size={16} />
          </button>
          <VoteButton
            state={vote}
            active={hasVoted}
            loading={voting}
            onClick={onVote}
          />
        </div>
      </div>
    </article>
  );
}

function ApartmentMap({
  items,
  votes,
  myVotes,
  votingId,
  onOpen,
  onVote,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const leafletRef = useRef(null);
  const markerLayerRef = useRef(null);
  const markersRef = useRef(new Map());
  const [ready, setReady] = useState(false);
  const [activeId, setActiveId] = useState(items[0]?.id || "");
  const itemKey = items.map((item) => item.id).join("|");
  const active = items.find((item) => item.id === activeId) || items[0];
  const activeRank = Math.max(
    1,
    items.findIndex((item) => item.id === active?.id) + 1
  );

  function fitVisible() {
    if (!mapRef.current || !leafletRef.current || !items.length) return;
    const bounds = leafletRef.current.latLngBounds(
      items.map((item) => [item.lat, item.lng])
    );
    mapRef.current.fitBounds(bounds, {
      paddingTopLeft: [48, 48],
      paddingBottomRight: [48, 190],
      maxZoom: 14,
      animate: true,
    });
  }

  useEffect(() => {
    if (!items.some((item) => item.id === activeId)) {
      setActiveId(items[0]?.id || "");
    }
  }, [activeId, itemKey, items]);

  useEffect(() => {
    let cancelled = false;

    import("leaflet").then((module) => {
      if (cancelled || !containerRef.current || mapRef.current) return;
      const L = module.default;
      leafletRef.current = L;
      const map = L.map(containerRef.current, {
        center: [39.958, -75.163],
        zoom: 13,
        zoomControl: true,
        scrollWheelZoom: true,
      });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);
      map.attributionControl.setPrefix(false);
      markerLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      window.setTimeout(() => map.invalidateSize(), 0);
      setReady(true);
    });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.stop();
        mapRef.current.remove();
      }
      mapRef.current = null;
      leafletRef.current = null;
      markerLayerRef.current = null;
      markersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;
    const layer = markerLayerRef.current;
    if (!ready || !L || !map || !layer) return;

    layer.clearLayers();
    markersRef.current.clear();
    items.forEach((item, index) => {
      const marker = L.marker([item.lat, item.lng], {
        icon: L.divIcon({
          className: "apartment-map-marker-shell",
          html: `<div class="apartment-map-marker"><span>#${
            index + 1
          }</span><strong>${currency(item.rent)}</strong></div>`,
          iconSize: [92, 36],
          iconAnchor: [46, 36],
        }),
        keyboard: true,
        title: `${item.name}, ${currency(item.rent)} per month`,
      }).addTo(layer);
      marker.on("click", () => {
        setActiveId(item.id);
        map.panTo([item.lat, item.lng], { animate: true });
      });
      markersRef.current.set(item.id, marker);
    });

    fitVisible();
  }, [itemKey, ready]);

  useEffect(() => {
    markersRef.current.forEach((marker, id) => {
      marker
        .getElement()
        ?.classList.toggle("selected", id === active?.id);
    });
  }, [active?.id, itemKey, ready]);

  return (
    <div className="apartment-map-shell">
      <div
        ref={containerRef}
        className="apartment-map"
        role="region"
        aria-label={`Map showing ${items.length} Philadelphia-area rentals`}
      />
      {!ready && (
        <div className="map-loading">
          <LoaderCircle className="spin" size={22} />
        </div>
      )}
      <button
        className="map-fit-button"
        onClick={fitVisible}
        title="Fit visible rentals"
        aria-label="Fit visible rentals"
      >
        <MapPin size={17} />
      </button>
      {active && (
        <article className="map-property-panel">
          <button className="map-panel-image" onClick={() => onOpen(active)}>
            <img src={active.image} alt={`${active.name} property`} />
            <span className="rank-badge">#{activeRank}</span>
          </button>
          <div className="map-panel-body">
            <div className="map-panel-title">
              <div>
                <p className="neighborhood">
                  {active.neighborhood} / {propertyType(active)}
                </p>
                <h3>{active.name}</h3>
              </div>
              <ScoreRing score={active.score} />
            </div>
            <div className="rent-row">
              <strong>{currency(active.rent)}</strong>
              <span>/mo</span>
              <i />
              <span>{active.layout}</span>
            </div>
            <p className="availability">
              <span className={active.availableNow ? "live" : ""} />
              {active.available}
            </p>
            <div className="map-panel-actions">
              <button
                className="details-button"
                onClick={() => onOpen(active)}
              >
                View details <ChevronRight size={16} />
              </button>
              <VoteButton
                state={votes[active.id]}
                active={myVotes.includes(active.id)}
                loading={votingId === active.id}
                onClick={() => onVote(active)}
              />
            </div>
          </div>
        </article>
      )}
    </div>
  );
}

function FilterPanel({ filters, setFilters, neighborhoods, onClose }) {
  const activeCount = [
    filters.layout !== "All",
    filters.propertyType !== "All",
    filters.neighborhood !== "All",
    filters.maxRent < 3000,
    filters.availableNow,
    filters.laundry,
    filters.parking,
  ].filter(Boolean).length;

  return (
    <aside className="filter-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Refine the list</p>
          <h2>Filters {activeCount ? `(${activeCount})` : ""}</h2>
        </div>
        <button className="icon-button mobile-only" onClick={onClose}>
          <X size={19} />
        </button>
      </div>

      <div className="filter-section">
        <label>Monthly budget</label>
        <div className="range-value">Up to {currency(filters.maxRent)}</div>
        <input
          className="range"
          type="range"
          min="1200"
          max="3000"
          step="50"
          value={filters.maxRent}
          onChange={(event) =>
            setFilters({ ...filters, maxRent: Number(event.target.value) })
          }
        />
        <div className="range-labels">
          <span>$1,200</span>
          <span>$3,000+</span>
        </div>
      </div>

      <div className="filter-section">
        <label>Layout</label>
        <div className="segmented">
          {["All", "Studio", "1 bedroom", "2+ bedrooms"].map((layout) => (
            <button
              key={layout}
              className={filters.layout === layout ? "active" : ""}
              onClick={() => setFilters({ ...filters, layout })}
            >
              {layout === "1 bedroom"
                ? "1 bed"
                : layout === "2+ bedrooms"
                ? "2+ bed"
                : layout}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-section">
        <label htmlFor="property-type">Property type</label>
        <div className="select-wrap">
          <select
            id="property-type"
            value={filters.propertyType}
            onChange={(event) =>
              setFilters({ ...filters, propertyType: event.target.value })
            }
          >
            <option>All</option>
            <option>Managed building</option>
            <option>Apartment</option>
            <option>House / townhouse</option>
          </select>
          <ChevronDown size={16} />
        </div>
      </div>

      <div className="filter-section">
        <label htmlFor="neighborhood">Neighborhood</label>
        <div className="select-wrap">
          <select
            id="neighborhood"
            value={filters.neighborhood}
            onChange={(event) =>
              setFilters({ ...filters, neighborhood: event.target.value })
            }
          >
            <option>All</option>
            {neighborhoods.map((neighborhood) => (
              <option key={neighborhood}>{neighborhood}</option>
            ))}
          </select>
          <ChevronDown size={16} />
        </div>
      </div>

      <div className="filter-section">
        <label>Must haves</label>
        {[
          ["availableNow", "Available now"],
          ["laundry", "In-unit laundry"],
          ["parking", "Parking available"],
        ].map(([key, label]) => (
          <label className="check-row" key={key}>
            <input
              type="checkbox"
              checked={filters[key]}
              onChange={(event) =>
                setFilters({ ...filters, [key]: event.target.checked })
              }
            />
            <span className="checkbox">
              <Check size={13} />
            </span>
            {label}
          </label>
        ))}
      </div>

      <button
        className="clear-button"
        onClick={() => setFilters({ ...emptyFilters, query: filters.query })}
      >
        Clear filters
      </button>
    </aside>
  );
}

function DetailDrawer({ apartment, vote, onClose, onVote, voting, hasVoted }) {
  const [imageIndex, setImageIndex] = useState(0);

  useEffect(() => {
    setImageIndex(0);
  }, [apartment?.id]);

  if (!apartment) return null;

  const images = listingImages(apartment);
  const activeImage = images[imageIndex] || images[0];
  const scoreRows = [
    ["Value", apartment.value],
    ["Walkability", apartment.walk],
    ["Transit", apartment.transit],
    ["Amenities", apartment.amenities],
    ["Space", apartment.space],
  ];

  function stepImage(direction) {
    setImageIndex(
      (current) => (current + direction + images.length) % images.length
    );
  }

  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <aside
        className="detail-drawer"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="drawer-image">
          <img src={activeImage} alt={`${apartment.name} property`} />
          <button
            className="icon-button floating"
            onClick={onClose}
            title="Close details"
            aria-label="Close details"
          >
            <X size={20} />
          </button>
          {images.length > 1 && (
            <div className="gallery-nav" aria-label="Property photos">
              <button
                type="button"
                onClick={() => stepImage(-1)}
                title="Previous photo"
                aria-label="Previous photo"
              >
                <ChevronLeft size={18} />
              </button>
              <span>
                {imageIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => stepImage(1)}
                title="Next photo"
                aria-label="Next photo"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
          <span className="image-credit">{apartment.imageCredit}</span>
        </div>
        <div className="drawer-content">
          <p className="neighborhood">
            {apartment.neighborhood} / {propertyType(apartment)}
          </p>
          <div className="drawer-title">
            <h2>{apartment.name}</h2>
            <ScoreRing score={apartment.score} />
          </div>
          <p className="drawer-address">
            <MapPin size={16} /> {apartment.address}
          </p>
          <div className="drawer-price">
            <strong>{currency(apartment.rent)}</strong>
            <span>/ month</span>
          </div>
          <div className="facts-row">
            <span>{apartment.layout}</span>
            <span>{squareFeet(apartment.sqft)}</span>
            <span>{apartment.available}</span>
          </div>
          <p className="drawer-blurb">{apartment.blurb}</p>

          <section className="score-section">
            <div className="section-title">
              <h3>Nest score</h3>
              <span>Weighted for one renter</span>
            </div>
            {scoreRows.map(([label, score]) => (
              <div className="score-row" key={label}>
                <span>{label}</span>
                <div className="score-track">
                  <i style={{ width: `${score * 10}%` }} />
                </div>
                <strong>{score.toFixed(1)}</strong>
              </div>
            ))}
          </section>

          <section>
            <div className="section-title">
              <h3>What stands out</h3>
            </div>
            <div className="amenity-grid">
              {apartment.tags.map((tag) => (
                <span key={tag}>
                  <Check size={15} /> {tag}
                </span>
              ))}
            </div>
          </section>

          <section className="friends-section">
            <div className="section-title">
              <h3>Friend votes</h3>
              <span>{vote?.count || 0} think it is cool</span>
            </div>
            {vote?.voters?.length ? (
              <div className="voter-list">
                {vote.voters.map((name, index) => (
                  <span key={`${name}-${index}`}>{name}</span>
                ))}
              </div>
            ) : (
              <p className="empty-copy">No votes yet. Make the first call.</p>
            )}
          </section>

          <div className="source-note">
            <p>
              Checked {apartment.verified}. Prices and specials can change
              quickly.
            </p>
            <a
              href={apartment.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              {apartment.sourceLabel} <ExternalLink size={14} />
            </a>
          </div>

          <div className="drawer-actions">
            <button
              className={`primary-button vote-wide ${
                hasVoted ? "voted" : ""
              }`}
              onClick={onVote}
              disabled={voting}
            >
              {voting ? (
                <LoaderCircle className="spin" size={18} />
              ) : (
                <Heart size={18} fill={hasVoted ? "currentColor" : "none"} />
              )}
              {hasVoted ? "Voted cool" : "Vote this one cool"}
            </button>
            <a
              className="source-button"
              href={apartment.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              View listing <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}

function NameDialog({ onSave, onClose }) {
  const [name, setName] = useState("");
  return (
    <div className="modal-backdrop">
      <form
        className="name-dialog"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim()) onSave(name.trim());
        }}
      >
        <button type="button" className="icon-button close" onClick={onClose}>
          <X size={18} />
        </button>
        <span className="dialog-icon">
          <Users size={22} />
        </span>
        <h2>Who is voting?</h2>
        <p>Your first name will appear beside rentals you vote for.</p>
        <label htmlFor="voter-name">First name</label>
        <input
          id="voter-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={18}
          placeholder="e.g. Harry"
          autoFocus
        />
        <button className="primary-button" disabled={!name.trim()}>
          Save and vote
        </button>
      </form>
    </div>
  );
}

export default function ApartmentBoard() {
  const [authState, setAuthState] = useState("checking");
  const [filters, setFilters] = useState(emptyFilters);
  const [sort, setSort] = useState("Nest score");
  const [view, setView] = useState("grid");
  const [votes, setVotes] = useState({});
  const [myVotes, setMyVotes] = useState([]);
  const [votingId, setVotingId] = useState("");
  const [selected, setSelected] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showName, setShowName] = useState(false);
  const [pendingVote, setPendingVote] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    fetch("/api/session")
      .then((response) => response.json())
      .then((payload) =>
        setAuthState(payload.authenticated ? "authenticated" : "locked")
      )
      .catch(() => setAuthState("locked"));
  }, []);

  useEffect(() => {
    if (authState !== "authenticated") return;
    const savedVotes = JSON.parse(
      localStorage.getItem("philly-nest-my-votes") || "[]"
    );
    setMyVotes(Array.isArray(savedVotes) ? savedVotes : []);
    fetch("/api/votes")
      .then((response) => response.json())
      .then((payload) => payload.votes && setVotes(payload.votes))
      .catch(() => setToast("Friend votes are temporarily unavailable."));
  }, [authState]);

  const neighborhoods = useMemo(
    () => [...new Set(apartments.map((item) => item.neighborhood))].sort(),
    []
  );

  const results = useMemo(() => {
    const query = filters.query.toLowerCase().trim();
    const filtered = apartments.filter((apartment) => {
      if (
        query &&
        !`${apartment.name} ${apartment.address} ${apartment.neighborhood} ${propertyType(
          apartment
        )} ${apartment.tags.join(" ")}`
          .toLowerCase()
          .includes(query)
      )
        return false;
      if (apartment.rent > filters.maxRent) return false;
      if (filters.layout === "2+ bedrooms") {
        if (!["2 bedrooms", "3 bedrooms"].includes(apartment.layout))
          return false;
      } else if (
        filters.layout !== "All" &&
        apartment.layout !== filters.layout
      ) {
        return false;
      }
      if (
        filters.propertyType !== "All" &&
        propertyTypeFilterValue(apartment) !== filters.propertyType
      )
        return false;
      if (
        filters.neighborhood !== "All" &&
        apartment.neighborhood !== filters.neighborhood
      )
        return false;
      if (filters.availableNow && !apartment.availableNow) return false;
      if (filters.laundry && !apartment.laundry) return false;
      if (filters.parking && !apartment.parking) return false;
      return true;
    });

    return [...filtered].sort((left, right) => {
      if (sort === "Lowest rent") return left.rent - right.rent;
      if (sort === "Most votes")
        return (votes[right.id]?.count || 0) - (votes[left.id]?.count || 0);
      if (sort === "Walkability") return right.walk - left.walk;
      return right.score - left.score;
    });
  }, [filters, sort, votes]);

  function flash(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2600);
  }

  async function castVote(apartment) {
    const voterName = localStorage.getItem("philly-nest-voter-name");
    if (!voterName) {
      setPendingVote(apartment);
      setShowName(true);
      return;
    }

    setVotingId(apartment.id);
    const response = await fetch("/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apartmentId: apartment.id,
        clientId: getClientId(),
        voterName,
      }),
    });
    const payload = await response.json();
    setVotingId("");
    if (!response.ok) {
      flash(payload.error || "Vote could not be saved.");
      return;
    }

    setVotes((current) => ({
      ...current,
      [apartment.id]: payload.state,
    }));
    const nextMyVotes = payload.voted
      ? [...new Set([...myVotes, apartment.id])]
      : myVotes.filter((id) => id !== apartment.id);
    setMyVotes(nextMyVotes);
    localStorage.setItem(
      "philly-nest-my-votes",
      JSON.stringify(nextMyVotes)
    );
    flash(payload.voted ? `Voted for ${apartment.name}` : "Vote removed");
  }

  function saveName(name) {
    localStorage.setItem("philly-nest-voter-name", name);
    setShowName(false);
    if (pendingVote) {
      const target = pendingVote;
      setPendingVote(null);
      window.setTimeout(() => castVote(target), 0);
    }
  }

  async function logout() {
    await fetch("/api/session", { method: "DELETE" });
    setAuthState("locked");
  }

  async function share() {
    const shareData = {
      title: "Philly Nest List",
      text: "Help me choose a Philadelphia-area rental.",
      url: window.location.href,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(window.location.href);
        flash("Link copied");
      }
    } catch {
      // Closing the native share sheet is not an error worth surfacing.
    }
  }

  if (authState === "checking") {
    return (
      <main className="loading-page">
        <span className="brand-mark">
          <Building2 size={22} />
        </span>
        <LoaderCircle className="spin" size={22} />
      </main>
    );
  }

  if (authState === "locked") {
    return (
      <LoginScreen onAuthenticated={() => setAuthState("authenticated")} />
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <Building2 size={19} />
          </span>
          <span>Philly Nest List</span>
        </div>
        <div className="topbar-actions">
          <button className="share-button" onClick={share}>
            <Share2 size={17} /> <span>Share</span>
          </button>
          <button className="icon-button" onClick={logout} title="Lock list">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <section className="intro-band">
        <div>
          <p className="eyebrow">Philadelphia-area rental hunt</p>
          <h1>Philadelphia-area rentals, ranked for real life.</h1>
          <p className="intro-copy">
            Buildings, apartments, and rowhomes ranked for a solo renter, with
            live-market pricing and votes from people whose taste you trust.
          </p>
        </div>
        <div className="intro-stats">
          <div>
            <strong>{apartments.length}</strong>
            <span>rentals</span>
          </div>
          <div>
            <strong>{currency(Math.min(...apartments.map((a) => a.rent)))}</strong>
            <span>lowest rent</span>
          </div>
          <div>
            <strong>
              {Object.values(votes).reduce(
                (total, item) => total + (item.count || 0),
                0
              )}
            </strong>
            <span>friend votes</span>
          </div>
        </div>
      </section>

      <section className="toolbar">
        <div className="search-field">
          <Search size={18} />
          <input
            value={filters.query}
            onChange={(event) =>
              setFilters({ ...filters, query: event.target.value })
            }
            placeholder="Search address, neighborhood, or amenity"
          />
        </div>
        <button
          className="filter-trigger"
          onClick={() => setShowFilters(true)}
        >
          <SlidersHorizontal size={17} /> Filters
        </button>
        <div className="sort-control">
          <span>Sort</span>
          <div className="select-wrap compact">
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option>Nest score</option>
              <option>Lowest rent</option>
              <option>Most votes</option>
              <option>Walkability</option>
            </select>
            <ChevronDown size={15} />
          </div>
        </div>
        <div className="view-toggle">
          <button
            className={view === "grid" ? "active" : ""}
            onClick={() => setView("grid")}
            title="Grid view"
          >
            <LayoutGrid size={17} />
          </button>
          <button
            className={view === "list" ? "active" : ""}
            onClick={() => setView("list")}
            title="List view"
          >
            <List size={18} />
          </button>
          <button
            className={view === "map" ? "active" : ""}
            onClick={() => setView("map")}
            title="Map view"
          >
            <MapIcon size={18} />
          </button>
        </div>
      </section>

      <div className="content-layout">
        <div
          className={`filter-overlay ${showFilters ? "open" : ""}`}
          onMouseDown={() => setShowFilters(false)}
        >
          <div onMouseDown={(event) => event.stopPropagation()}>
            <FilterPanel
              filters={filters}
              setFilters={setFilters}
              neighborhoods={neighborhoods}
              onClose={() => setShowFilters(false)}
            />
          </div>
        </div>

        <section className="results">
          <div className="results-heading">
            <p>
              <strong>{results.length}</strong>{" "}
              {results.length === 1 ? "match" : "matches"}
            </p>
            <span>Availability checked Jul 29</span>
          </div>

          {results.length && view === "map" ? (
            <ApartmentMap
              items={results}
              votes={votes}
              myVotes={myVotes}
              votingId={votingId}
              onVote={castVote}
              onOpen={setSelected}
            />
          ) : results.length ? (
            <div className={`card-grid ${view === "list" ? "list-view" : ""}`}>
              {results.map((apartment, index) => (
                <ApartmentCard
                  key={apartment.id}
                  apartment={apartment}
                  rank={index + 1}
                  vote={votes[apartment.id]}
                  hasVoted={myVotes.includes(apartment.id)}
                  voting={votingId === apartment.id}
                  onVote={() => castVote(apartment)}
                  onOpen={() => setSelected(apartment)}
                />
              ))}
            </div>
          ) : (
            <div className="empty-results">
              <Filter size={26} />
              <h2>No rentals match those filters.</h2>
              <p>Try widening the budget or clearing one of the must-haves.</p>
              <button
                className="clear-button"
                onClick={() => setFilters(emptyFilters)}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
      </div>

      <DetailDrawer
        apartment={selected}
        vote={selected ? votes[selected.id] : null}
        onClose={() => setSelected(null)}
        onVote={() => selected && castVote(selected)}
        voting={selected && votingId === selected.id}
        hasVoted={selected && myVotes.includes(selected.id)}
      />

      {showName && (
        <NameDialog
          onSave={saveName}
          onClose={() => {
            setShowName(false);
            setPendingVote(null);
          }}
        />
      )}

      {toast && <div className="toast">{toast}</div>}
    </main>
  );
}
