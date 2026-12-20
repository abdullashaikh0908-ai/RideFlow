
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  MapPin, Calculator, ArrowRight, Clock3, ShieldCheck, Route
} from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';

// Format a readable address from Photon / OpenStreetMap results
function formatPlace(place) {
  const p = place.properties || {};
  const coordinates = place.geometry?.coordinates;

  if (!Array.isArray(coordinates) || coordinates.length !== 2) {
    return null;
  }

  const lng = Number(coordinates[0]);
  const lat = Number(coordinates[1]);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  const street = [p.housenumber, p.street].filter(Boolean).join(' ');

  const parts = [
    p.name,
    street,
    p.suburb || p.neighbourhood,
    p.city || p.town || p.village || p.district,
    p.state,
    p.postcode,
    p.country
  ].filter(Boolean);

  const address = [...new Set(parts)].join(', ');

  return {
    name: p.name || street || p.suburb || p.city || 'Unnamed place',
    address: address || 'Address unavailable',
    lat,
    lng
  };
}

// Validate selected place and coordinates
function isValidPlace(place) {
  return (
    Boolean(place?.address) &&
    Number.isFinite(Number(place?.lat)) &&
    Number.isFinite(Number(place?.lng)) &&
    Number(place.lat) >= -90 &&
    Number(place.lat) <= 90 &&
    Number(place.lng) >= -180 &&
    Number(place.lng) <= 180
  );
}

// Location autocomplete component
function LocationAutocomplete({
  label,
  value,
  onChange,
  onSelect,
  placeholder
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (value.trim().length < 2 || !open) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        setLoading(true);

        const params = new URLSearchParams({
          q: value,
          limit: '6',
          lat: '19.0330',
          lon: '73.0297',
          lang: 'en'
        });

        const response = await fetch(
          `https://photon.komoot.io/api/?${params}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error('Location search failed.');
        }

        const data = await response.json();

        setSuggestions(
          (data.features || [])
            .map(formatPlace)
            .filter(Boolean)
        );

      } catch (error) {
        if (error.name !== 'AbortError') {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, open]);

  const handleChange = (e) => {
    onChange(e.target.value);
    onSelect(null);
    setOpen(true);
  };

  const choosePlace = (place) => {
    onChange(place.address);
    onSelect({
      name: place.name,
      address: place.address,
      lat: Number(place.lat),
      lng: Number(place.lng)
    });

    setSuggestions([]);
    setOpen(false);
  };

  return (
    <label className="location-field">
      {label}

      <div className="location-input-wrap">
        <div className="input-icon">
          <MapPin />

          <input
            required
            autoComplete="off"
            placeholder={placeholder}
            value={value}
            onChange={handleChange}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 180)}
          />
        </div>

        {open && value.trim().length >= 2 && (
          <div className="location-suggestions">
            {loading && (
              <div className="suggestion-message">
                Searching places...
              </div>
            )}

            {!loading && suggestions.length === 0 && (
              <div className="suggestion-message">
                No matching places found.
              </div>
            )}

            {!loading && suggestions.map((place, index) => (
              <button
                type="button"
                className="location-suggestion"
                key={`${place.lat}-${place.lng}-${index}`}
                onMouseDown={e => e.preventDefault()}
                onClick={() => choosePlace(place)}
              >
                <MapPin size={17} />

                <span>
                  <strong>{place.name}</strong>
                  <small>{place.address}</small>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </label>
  );
}

export default function CustomerHome() {
  const { user } = useAuth();

  const [form, setForm] = useState({
    pickup: '',
    destination: '',
    vehicleType: 'sedan',
    notes: ''
  });

  const [pickupPlace, setPickupPlace] = useState(null);
  const [destinationPlace, setDestinationPlace] = useState(null);

  const [distanceKm, setDistanceKm] = useState(null);
  const [estimate, setEstimate] = useState(null);

  const [routeStatus, setRouteStatus] = useState('idle');
  const [routeError, setRouteError] = useState('');

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(false);

  const requestId = useRef(0);

  const update = (key, value) => {
    setForm(previous => ({
      ...previous,
      [key]: value
    }));
  };

  // Calculate actual road distance and vehicle-specific fare
  const calculateRouteAndFare = useCallback(
    async (pickup, destination, vehicleType) => {
      if (!isValidPlace(pickup) || !isValidPlace(destination)) {
        setRouteStatus('error');
        setRouteError('Please select valid locations from suggestions.');
        return;
      }

      const currentRequest = ++requestId.current;

      setRouteStatus('loading');
      setRouteError('');
      setEstimate(null);
      setDistanceKm(null);
      setError('');

      try {
        const pickupLat = Number(pickup.lat);
        const pickupLng = Number(pickup.lng);
        const destinationLat = Number(destination.lat);
        const destinationLng = Number(destination.lng);

        const routeUrl =
          `https://router.project-osrm.org/route/v1/driving/` +
          `${pickupLng},${pickupLat};${destinationLng},${destinationLat}` +
          `?overview=false&alternatives=false&steps=false`;

        const routeResponse = await fetch(routeUrl);

        if (!routeResponse.ok) {
          throw new Error('Could not connect to the routing service.');
        }

        const routeData = await routeResponse.json();

        if (routeData.code !== 'Ok' || !routeData.routes?.length) {
          throw new Error('No driving route found for these locations.');
        }

        const actualDistance = routeData.routes[0].distance / 1000;
        const calculatedDistance = Number(actualDistance.toFixed(1));

        if (
          !Number.isFinite(calculatedDistance) ||
          calculatedDistance < 0.1 ||
          calculatedDistance > 500
        ) {
          throw new Error('Invalid route distance received.');
        }

        if (currentRequest !== requestId.current) return;

        setDistanceKm(calculatedDistance);

        const { data } = await api.get('/rides/estimate', {
          params: {
            distanceKm: calculatedDistance,
            vehicleType
          }
        });

        if (currentRequest !== requestId.current) return;

        setEstimate(data);
        setRouteStatus('success');

      } catch (err) {
        if (currentRequest !== requestId.current) return;

        setRouteStatus('error');
        setRouteError(
          err.response?.data?.message ||
          err.message ||
          'Unable to calculate route and fare.'
        );
      }
    },
    []
  );

  // Recalculate when locations or vehicle type changes
  useEffect(() => {
    if (!pickupPlace || !destinationPlace) {
      requestId.current++;
      setDistanceKm(null);
      setEstimate(null);
      setRouteStatus('idle');
      setRouteError('');
      return;
    }

    if (!isValidPlace(pickupPlace) || !isValidPlace(destinationPlace)) {
      requestId.current++;
      setDistanceKm(null);
      setEstimate(null);
      setRouteStatus('error');
      setRouteError('Please select both locations again.');
      return;
    }

    if (
      Number(pickupPlace.lat) === Number(destinationPlace.lat) &&
      Number(pickupPlace.lng) === Number(destinationPlace.lng)
    ) {
      requestId.current++;
      setDistanceKm(null);
      setEstimate(null);
      setRouteStatus('error');
      setRouteError('Pickup and destination cannot be the same.');
      return;
    }

    calculateRouteAndFare(
      pickupPlace,
      destinationPlace,
      form.vehicleType
    );

    return () => {
      requestId.current++;
    };
  }, [
    pickupPlace,
    destinationPlace,
    form.vehicleType,
    calculateRouteAndFare
  ]);

  const getEstimate = () => {
    if (!pickupPlace || !destinationPlace) {
      setError('Please select both locations first.');
      return;
    }

    calculateRouteAndFare(
      pickupPlace,
      destinationPlace,
      form.vehicleType
    );
  };

  // Submit booking
  const book = async (e) => {
    e.preventDefault();

    setMessage('');
    setError('');

    if (!isValidPlace(pickupPlace) || !isValidPlace(destinationPlace)) {
      setError(
        'Please select pickup and destination from the location suggestions.'
      );
      return;
    }

    if (
      Number(pickupPlace.lat) === Number(destinationPlace.lat) &&
      Number(pickupPlace.lng) === Number(destinationPlace.lng)
    ) {
      setError('Pickup and destination cannot be the same.');
      return;
    }

    if (routeStatus !== 'success' || !distanceKm || !estimate) {
      setError('Please wait for the route and fare calculation to finish.');
      return;
    }

    try {
      setBooking(true);

      // Explicitly convert all coordinates into numbers
      const bookingPayload = {
        pickup: {
          address: pickupPlace.address,
          lat: Number(pickupPlace.lat),
          lng: Number(pickupPlace.lng)
        },

        destination: {
          address: destinationPlace.address,
          lat: Number(destinationPlace.lat),
          lng: Number(destinationPlace.lng)
        },

        distanceKm: Number(distanceKm),
        vehicleType: form.vehicleType,
        notes: form.notes
      };

      // Final coordinate validation before sending request
      if (
        !Number.isFinite(bookingPayload.pickup.lat) ||
        !Number.isFinite(bookingPayload.pickup.lng) ||
        !Number.isFinite(bookingPayload.destination.lat) ||
        !Number.isFinite(bookingPayload.destination.lng)
      ) {
        throw new Error('Invalid location coordinates. Please select locations again.');
      }

      const { data } = await api.post('/rides', bookingPayload);

      setMessage(
        `Ride requested successfully. Booking ID: ${data.ride._id}`
      );

      requestId.current++;

      setForm({
        pickup: '',
        destination: '',
        vehicleType: 'sedan',
        notes: ''
      });

      setPickupPlace(null);
      setDestinationPlace(null);
      setDistanceKm(null);
      setEstimate(null);
      setRouteStatus('idle');
      setRouteError('');

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Booking failed.'
      );
    } finally {
      setBooking(false);
    }
  };

  return (
    <>
      <section className="welcome">
        <div>
          <p className="eyebrow">CUSTOMER PORTAL</p>
          <h1>Where to, {user?.name?.split(' ')[0]}?</h1>
          <p>
            Plan your next trip with transparent fares and simple booking.
          </p>
        </div>

        <div className="welcome-icon">
          <MapPin size={30} />
        </div>
      </section>

      {message && <div className="success">{message}</div>}
      {error && <div className="alert">{error}</div>}

      <div className="booking-grid">
        <form className="panel booking-form" onSubmit={book}>
          <div className="panel-title">
            <div>
              <h2>Book a ride</h2>
              <p className="muted">
                Enter your pickup and destination.
              </p>
            </div>

            <span className="tag">NEW BOOKING</span>
          </div>

          <LocationAutocomplete
            label="Pickup location"
            placeholder="Search pickup place or address..."
            value={form.pickup}
            onChange={value => update('pickup', value)}
            onSelect={setPickupPlace}
          />

          <LocationAutocomplete
            label="Destination"
            placeholder="Search destination or address..."
            value={form.destination}
            onChange={value => update('destination', value)}
            onSelect={setDestinationPlace}
          />

          <div className="two-fields">
            <label>
              Calculated road distance

              <input
                type="text"
                readOnly
                value={
                  distanceKm !== null
                    ? `${distanceKm} km`
                    : routeStatus === 'loading'
                      ? 'Calculating...'
                      : 'Select locations'
                }
              />
            </label>

            <label>
              Vehicle type

              <select
                value={form.vehicleType}
                onChange={e => update('vehicleType', e.target.value)}
              >
                <option value="sedan">Sedan</option>
                <option value="hatchback">Hatchback</option>
                <option value="suv">SUV</option>
              </select>
            </label>
          </div>

          {routeStatus === 'loading' && (
            <div className="suggestion-message">
              Calculating driving distance and fare...
            </div>
          )}

          {routeStatus === 'success' && (
            <div className="success">
              <Route size={16} />
              {' '}Route calculated successfully: {distanceKm} km
            </div>
          )}

          {routeStatus === 'error' && (
            <div className="alert">
              {routeError}
            </div>
          )}

          <label>
            Special instructions (optional)

            <textarea
              rows="2"
              maxLength="300"
              placeholder="Luggage, pickup notes..."
              value={form.notes}
              onChange={e => update('notes', e.target.value)}
            />
          </label>

          <button
            type="button"
            className="btn secondary"
            onClick={getEstimate}
            disabled={
              !pickupPlace ||
              !destinationPlace ||
              routeStatus === 'loading'
            }
          >
            <Calculator size={17} />
            {routeStatus === 'loading' ? 'Calculating...' : 'Calculate fare'}
          </button>

          <button
            className="btn primary full"
            disabled={
              booking ||
              routeStatus !== 'success' ||
              !estimate ||
              !distanceKm
            }
          >
            {booking ? 'Booking...' : 'Request ride'}
            <ArrowRight size={17} />
          </button>
        </form>

        <aside className="side-stack">
          <div className="fare-card">
            <div className="fare-top">
              <span>
                <Calculator size={18} />
                FARE ESTIMATE
              </span>

              <span className="live-dot">● indicative</span>
            </div>

            <p className="fare-amount">
              ₹{estimate?.fare ?? '—'}
            </p>

            <p>
              {distanceKm !== null
                ? `Estimated for ${distanceKm} km · INR`
                : 'Select locations to calculate fare'}
            </p>

            <div className="fare-line">
              <span>Selected vehicle</span>
              <b>
                {form.vehicleType.charAt(0).toUpperCase() +
                  form.vehicleType.slice(1)}
              </b>
            </div>

            <div className="fare-line">
              <span>Distance</span>
              <b>{distanceKm !== null ? `${distanceKm} km` : '—'}</b>
            </div>

            <small>
              Fare is calculated using the selected vehicle and estimated
              driving distance. Final fare may vary.
            </small>
          </div>

          <div className="panel benefit">
            <ShieldCheck />

            <div>
              <b>Safer, organized rides</b>
              <p className="muted">
                Your bookings and trip updates stay in your account.
              </p>
            </div>
          </div>

          <div className="panel benefit">
            <Clock3 />

            <div>
              <b>Track ride status</b>
              <p className="muted">
                Visit My rides to view booking progress and driver details.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
