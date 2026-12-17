// ============================================================
//  PUBLIC BOOKING PAGE
//  Customer-facing booking page (no admin login required)
//  Self-service: book, reschedule, cancel with token
// ============================================================

import { useState, useEffect } from 'react';

export default function PublicBookingPage() {
  const [pageId, setPageId] = useState(null);
  const [page, setPage] = useState(null);
  const [services, setServices] = useState([]);
  const [staff, setStaff] = useState([]);
  const [step, setStep] = useState(1); // 1=select service, 2=date/time, 3=details, 4=confirm
  const [selectedService, setSelectedService] = useState(null);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [slots, setSlots] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);
  const [rescheduleToken, setRescheduleToken] = useState(null);

  useEffect(() => {
    const path = window.location.pathname;
    const match = path.match(/\/book\/([a-zA-Z0-9-]+)/);
    if (match) {
      setPageId(match[1]);
      loadPage(match[1]);
    }
    // Check for reschedule token
    const url = new URL(window.location.href);
    const token = url.searchParams.get('token');
    if (token) {
      setRescheduleToken(token);
      loadByToken(token);
    }
  }, []);

  async function loadPage(pid) {
    try {
      const res = await fetch(`/api/public/${pid}`);
      const data = await res.json();
      if (data.page) {
        setPage(data.page);
        setServices(data.services || []);
        setStaff(data.staff || []);
      } else if (data.error) {
        setError(data.error);
      }
    } catch (e) {
      setError('Failed to load booking page');
    }
  }

  async function loadByToken(token) {
    try {
      const res = await fetch(`/api/public/booking/${token}`);
      const data = await res.json();
      if (data.booking) {
        setBooking(data.booking);
        setSelectedService({ id: data.booking.service_id, name: data.booking.service_name });
        setSelectedStaff({ id: data.booking.staff_id, name: data.booking.staff_name });
        setSelectedDate(data.booking.date);
        setSelectedSlot(data.booking.time_slot);
        setName(data.booking.visitor_name);
        setEmail(data.booking.visitor_email);
        setPhone(data.booking.visitor_phone || '');
      } else if (data.error) {
        setError(data.error);
      }
    } catch (e) {
      setError('Invalid booking link');
    }
  }

  async function loadSlots(serviceId, staffId, date) {
    if (!date || !serviceId) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ serviceId, staffId: staffId || '', date });
      const res = await fetch(`/api/public/${pageId}/slots?${params}`);
      const data = await res.json();
      setSlots(data.slots || []);
    } catch (e) {
      setError('Failed to load time slots');
    } finally {
      setLoading(false);
    }
  }

  async function submitBooking() {
    if (!name || !email) {
      setError('Please fill in your name and email');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/public/${pageId}/book`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: selectedService.id,
          staff_id: selectedStaff?.id,
          date: selectedDate,
          time_slot: selectedSlot,
          visitor_name: name,
          visitor_email: email,
          visitor_phone: phone,
          notes,
          reschedule_token: rescheduleToken,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setBooking(data.booking);
        setStep(5);
        // Copy link for customer
        if (data.booking?.manage_url) {
          navigator.clipboard?.writeText(window.location.origin + data.booking.manage_url);
        }
      } else {
        setError(data.error || 'Booking failed');
      }
    } catch (e) {
      setError('Failed to submit booking. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function cancelBooking() {
    if (!booking?.cancel_token) return;
    if (!confirm('Are you sure you want to cancel this booking?')) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/public/booking/${booking.cancel_token}/cancel`, { method: 'POST' });
      if (res.ok) {
        setBooking({ ...booking, status: 'cancelled' });
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to cancel');
      }
    } catch (e) {
      setError('Failed to cancel booking');
    } finally {
      setLoading(false);
    }
  }

  if (error && !page && !booking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">⚠️</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Booking Page Unavailable</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <p className="text-sm text-gray-500">If this problem persists, please contact the business directly.</p>
        </div>
      </div>
    );
  }

  if (!page && !booking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  // Success / Confirmation view
  if (step === 5 || booking?.status === 'confirmed') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">✓</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">Booking Confirmed!</h1>
          <p className="text-gray-600 text-center mb-6">
            We've sent a confirmation to <strong>{booking.visitor_email}</strong>
          </p>
          <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-gray-600">Service:</span><span className="font-medium">{selectedService?.name || booking.service_name}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Date:</span><span className="font-medium">{selectedDate || booking.date}</span></div>
            <div className="flex justify-between"><span className="text-gray-600">Time:</span><span className="font-medium">{selectedSlot || booking.time_slot}</span></div>
            {booking.manage_url && (
              <div className="pt-2 border-t border-gray-200">
                <p className="text-xs text-gray-500 mb-1">Manage your booking:</p>
                <input
                  type="text"
                  readOnly
                  value={window.location.origin + booking.manage_url}
                  className="w-full px-2 py-1 text-xs bg-white border border-gray-300 rounded"
                  onClick={(e) => e.target.select()}
                />
              </div>
            )}
          </div>
          <p className="text-xs text-center text-gray-500 mt-4">
            A confirmation link has been copied to your clipboard.
          </p>
          <a href={`/book/${pageId}`} className="block text-center text-blue-600 hover:text-blue-700 mt-4 text-sm">
            Book another appointment
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white">
            <h1 className="text-2xl font-bold">{page?.business_name || page?.title || 'Book an Appointment'}</h1>
            {page?.tagline && <p className="text-blue-100 mt-1">{page.tagline}</p>}
          </div>

          {/* Progress indicator */}
          <div className="px-6 pt-6 flex justify-between text-xs">
            {[1, 2, 3, 4].map((s) => (
              <div key={s} className={`flex-1 ${s < 4 ? 'mr-2' : ''}`}>
                <div className={`h-2 rounded-full ${step >= s ? 'bg-blue-600' : 'bg-gray-200'}`} />
                <p className={`mt-1 text-center ${step >= s ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>
                  {['Service', 'Date/Time', 'Details', 'Confirm'][s - 1]}
                </p>
              </div>
            ))}
          </div>

          {error && (
            <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="p-6">
            {/* Step 1: Select Service */}
            {step === 1 && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Select a Service</h2>
                {services.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No services available</p>
                ) : (
                  <div className="space-y-2">
                    {services.map(s => (
                      <button
                        key={s.id}
                        onClick={() => { setSelectedService(s); setStep(2); }}
                        className="w-full text-left p-4 border border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-medium">{s.name}</div>
                            {s.description && <div className="text-sm text-gray-600 mt-1">{s.description}</div>}
                            <div className="text-xs text-gray-500 mt-1">{s.duration} min</div>
                          </div>
                          {s.price > 0 && <div className="font-bold text-blue-600">${s.price}</div>}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Date/Time */}
            {step === 2 && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Choose Date & Time</h2>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select staff (optional)</label>
                  <select
                    value={selectedStaff?.id || ''}
                    onChange={(e) => {
                      const s = staff.find(x => x.id === e.target.value);
                      setSelectedStaff(s || null);
                      loadSlots(selectedService.id, e.target.value, selectedDate);
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="">Any staff member</option>
                    {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Select Date</label>
                  <input
                    type="date"
                    value={selectedDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => { setSelectedDate(e.target.value); loadSlots(selectedService.id, selectedStaff?.id, e.target.value); }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                {selectedDate && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Available Times</label>
                    {loading ? (
                      <div className="text-center py-4"><div className="animate-spin w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full mx-auto"></div></div>
                    ) : slots.length === 0 ? (
                      <p className="text-gray-500 text-center py-4">No slots available for this date</p>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {slots.map(slot => (
                          <button
                            key={slot}
                            onClick={() => { setSelectedSlot(slot); setStep(3); }}
                            className="px-3 py-2 border border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition text-sm"
                          >
                            {slot}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <button onClick={() => setStep(1)} className="mt-4 text-sm text-gray-600 hover:text-gray-800">← Back</button>
              </div>
            )}

            {/* Step 3: Your Details */}
            {step === 3 && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Your Details</h2>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                    <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg" required />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Phone (optional)</label>
                    <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
                    <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                  </div>
                </div>
                <div className="flex justify-between mt-4">
                  <button onClick={() => setStep(2)} className="text-sm text-gray-600 hover:text-gray-800">← Back</button>
                  <button
                    onClick={() => { if (!name || !email) { setError('Name and email are required'); return; } setError(''); setStep(4); }}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Continue →
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Confirm */}
            {step === 4 && (
              <div>
                <h2 className="text-lg font-semibold mb-4">Confirm Your Booking</h2>
                <div className="bg-gray-50 rounded-xl p-4 space-y-3 text-sm">
                  <div className="flex justify-between"><span className="text-gray-600">Service:</span><span className="font-medium">{selectedService?.name}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Staff:</span><span className="font-medium">{selectedStaff?.name || 'Any'}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Date:</span><span className="font-medium">{selectedDate}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Time:</span><span className="font-medium">{selectedSlot}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Name:</span><span className="font-medium">{name}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Email:</span><span className="font-medium">{email}</span></div>
                  {phone && <div className="flex justify-between"><span className="text-gray-600">Phone:</span><span className="font-medium">{phone}</span></div>}
                </div>
                <div className="flex justify-between mt-6">
                  <button onClick={() => setStep(3)} className="text-sm text-gray-600 hover:text-gray-800">← Back</button>
                  <button
                    onClick={submitBooking}
                    disabled={loading}
                    className="px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:opacity-90 disabled:opacity-50 font-medium"
                  >
                    {loading ? 'Confirming...' : 'Confirm Booking'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Cancel section for existing bookings */}
        {booking && booking.status === 'confirmed' && booking.cancel_token && (
          <div className="mt-4 text-center">
            <button onClick={cancelBooking} className="text-sm text-red-600 hover:text-red-700">
              Cancel this booking
            </button>
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-xs text-gray-500 mt-4">
          Powered by BookMe · <a href="/privacy" className="underline">Privacy</a> · <a href="/terms" className="underline">Terms</a>
        </p>
      </div>
    </div>
  );
}
