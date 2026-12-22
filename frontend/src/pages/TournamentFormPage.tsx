import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { getErrorMessage } from '../api/client';
import {
  createTournamentApi,
  getTournamentApi,
  updateTournamentApi,
} from '../api/tournaments';
import { Alert } from '../components/ui/Alert';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { RegistrationType } from '../types/models';
import { toDateTimeLocalValue } from '../utils/format';

export function TournamentFormPage() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const isEditMode = Boolean(tournamentId);
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [sport, setSport] = useState('');
  const [format, setFormat] = useState('');
  const [registrationType, setRegistrationType] =
    useState<RegistrationType>('INDIVIDUAL');
  const [maxParticipants, setMaxParticipants] = useState('16');
  const [registrationStartDate, setRegistrationStartDate] = useState('');
  const [registrationEndDate, setRegistrationEndDate] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [venue, setVenue] = useState('');

  const [isLoading, setIsLoading] = useState(isEditMode);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tournamentId) return;
    let active = true;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const t = await getTournamentApi(tournamentId!);
        if (!active) return;
        setName(t.name);
        setDescription(t.description);
        setSport(t.sport);
        setFormat(t.format);
        setRegistrationType(t.registrationType);
        setMaxParticipants(String(t.maxParticipants));
        setRegistrationStartDate(toDateTimeLocalValue(t.registrationStartDate));
        setRegistrationEndDate(toDateTimeLocalValue(t.registrationEndDate));
        setStartDate(toDateTimeLocalValue(t.startDate));
        setEndDate(toDateTimeLocalValue(t.endDate));
        setVenue(t.venue);
      } catch (err) {
        if (active) setError(getErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [tournamentId]);

  const validateClient = (): string | null => {
    if (name.trim().length < 3) return 'Tournament name must be at least 3 characters.';
    if (description.trim().length < 10) {
      return 'Description must be at least 10 characters.';
    }
    if (!sport.trim()) return 'Sport is required.';
    if (!format.trim()) return 'Format is required.';
    if (!venue.trim()) return 'Venue is required.';

    const maxNum = Number(maxParticipants);
    if (!Number.isInteger(maxNum) || maxNum < 2) {
      return 'Maximum participants must be a whole number of at least 2.';
    }

    if (!registrationStartDate || !registrationEndDate || !startDate || !endDate) {
      return 'All registration and tournament dates are required.';
    }

    const regStart = new Date(registrationStartDate);
    const regEnd = new Date(registrationEndDate);
    const tourStart = new Date(startDate);
    const tourEnd = new Date(endDate);

    if (regStart > regEnd) {
      return 'Registration start date must not be after registration end date.';
    }
    if (tourStart > tourEnd) {
      return 'Tournament start date must not be after tournament end date.';
    }
    if (regStart > tourStart) {
      return 'Registration start date must not be after tournament start date.';
    }
    if (regEnd > tourStart) {
      return 'Registration end date must not be after tournament start date.';
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validationError = validateClient();
    if (validationError) {
      setError(validationError);
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      sport: sport.trim(),
      format: format.trim(),
      registrationType,
      maxParticipants: Number(maxParticipants),
      registrationStartDate: new Date(registrationStartDate).toISOString(),
      registrationEndDate: new Date(registrationEndDate).toISOString(),
      startDate: new Date(startDate).toISOString(),
      endDate: new Date(endDate).toISOString(),
      venue: venue.trim(),
    };

    setIsSubmitting(true);
    try {
      if (isEditMode && tournamentId) {
        const res = await updateTournamentApi(tournamentId, payload);
        navigate(`/tournaments/${res.data.tournament.id}`);
      } else {
        const res = await createTournamentApi(payload);
        navigate(`/tournaments/${res.data.tournament.id}`);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner label="Loading tournament form..." />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to={isEditMode ? `/tournaments/${tournamentId}` : '/organizer/tournaments'}
          className="btn-secondary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
      </div>

      <div className="card p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            {isEditMode ? 'Edit Tournament' : 'Create New Tournament'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isEditMode
              ? 'Update tournament settings. Date consistency and capacity rules are validated.'
              : 'New tournaments start in DRAFT status so you can review everything before publishing.'}
          </p>
        </div>

        {error && (
          <div className="mb-5">
            <Alert variant="error" message={error} onDismiss={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div>
            <label htmlFor="t-name" className="block text-sm font-medium text-slate-700">
              Tournament Name *
            </label>
            <input
              id="t-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Metro Summer Badminton Open"
              className="input-field mt-1"
            />
          </div>

          <div>
            <label htmlFor="t-desc" className="block text-sm font-medium text-slate-700">
              Description *
            </label>
            <textarea
              id="t-desc"
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide tournament rules, eligibility, and schedule highlights..."
              className="input-field mt-1"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="t-sport" className="block text-sm font-medium text-slate-700">
                Sport *
              </label>
              <input
                id="t-sport"
                type="text"
                required
                value={sport}
                onChange={(e) => setSport(e.target.value)}
                placeholder="e.g. Football, Basketball, Tennis"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label htmlFor="t-format" className="block text-sm font-medium text-slate-700">
                Format *
              </label>
              <input
                id="t-format"
                type="text"
                required
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                placeholder="e.g. Single Elimination, Round Robin"
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="t-reg-type" className="block text-sm font-medium text-slate-700">
                Registration Type *
              </label>
              <select
                id="t-reg-type"
                value={registrationType}
                onChange={(e) => setRegistrationType(e.target.value as RegistrationType)}
                className="input-field mt-1"
              >
                <option value="INDIVIDUAL">Individual</option>
                <option value="TEAM">Team</option>
              </select>
            </div>

            <div>
              <label htmlFor="t-max" className="block text-sm font-medium text-slate-700">
                Maximum Participants *
              </label>
              <input
                id="t-max"
                type="number"
                min={2}
                max={10000}
                required
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(e.target.value)}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div>
            <label htmlFor="t-venue" className="block text-sm font-medium text-slate-700">
              Venue / Location *
            </label>
            <input
              id="t-venue"
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Central Sports Complex, Arena 2"
              className="input-field mt-1"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="t-reg-start" className="block text-sm font-medium text-slate-700">
                Registration Start Date *
              </label>
              <input
                id="t-reg-start"
                type="datetime-local"
                required
                value={registrationStartDate}
                onChange={(e) => setRegistrationStartDate(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label htmlFor="t-reg-end" className="block text-sm font-medium text-slate-700">
                Registration End Date *
              </label>
              <input
                id="t-reg-end"
                type="datetime-local"
                required
                value={registrationEndDate}
                onChange={(e) => setRegistrationEndDate(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label htmlFor="t-start" className="block text-sm font-medium text-slate-700">
                Tournament Start Date *
              </label>
              <input
                id="t-start"
                type="datetime-local"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label htmlFor="t-end" className="block text-sm font-medium text-slate-700">
                Tournament End Date *
              </label>
              <input
                id="t-end"
                type="datetime-local"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
            <Link
              to={isEditMode ? `/tournaments/${tournamentId}` : '/organizer/tournaments'}
              className="btn-secondary"
            >
              Cancel
            </Link>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              <Save className="h-4 w-4" />
              {isSubmitting
                ? isEditMode
                  ? 'Saving...'
                  : 'Creating...'
                : isEditMode
                  ? 'Save Changes'
                  : 'Create Tournament'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

