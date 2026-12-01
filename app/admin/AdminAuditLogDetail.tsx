'use client';

import {
  useEffect,
  useState
} from 'react';

import type {
  CSSProperties
} from 'react';

import {
  ArrowLeft,
  ClipboardList,
  Clock,
  User,
  FileCode,
  Copy,
  Check,
  AlertTriangle,
  Loader2,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';

import type {
  AuditAction,
  AuditLogEntry,
  AuditSnapshot
} from '@/lib/admin/audit';

type Props = {
  auditId: string;
  onClose: () => void;
};

type FieldChange = {
  field: string;
  oldValue: unknown;
  newValue: unknown;
  oldExists: boolean;
  newExists: boolean;
};

const GOLD = '#d4af37';

const ACTION_COLORS: Record<AuditAction, string> = {
  created: GOLD,
  updated: '#93c5fd',
  published: '#86efac',
  unpublished: '#fbbf24',
  deleted: '#f87171'
};

const FIELD_LABELS: Record<string, string> = {
  id: 'Record ID',
  season: 'Season',
  award_id: 'Award',
  player_id: 'Player ID',
  gm_id: 'GM ID',
  recipient_name: 'Recipient',
  position: 'Position',
  franchise_id: 'Franchise ID',
  franchise_name: 'Franchise',
  fantasy_points: 'Fantasy Points',
  notes: 'Notes',
  selection: 'Selection Method',
  status: 'Status',
  name: 'Name',
  category: 'Category',
  induction_season: 'Induction Season',
  career_start: 'Career Start',
  career_end: 'Career End',
  franchise_ids: 'Franchises',
  achievements: 'Achievements',
  biography: 'Biography',
  image_url: 'Image URL',
  created_by: 'Created By',
  updated_by: 'Updated By',
  created_at: 'Created At',
  updated_at: 'Updated At',
  published_at: 'Published At',
  inducted_at: 'Inducted At'
};

const METADATA_FIELDS = new Set([
  'id',
  'created_by',
  'updated_by',
  'created_at',
  'updated_at'
]);

const panelStyle: CSSProperties = {
  background: '#111827',
  border: '1px solid #374151',
  borderRadius: '14px',
  padding: '22px',
  color: '#ffffff'
};

const buttonStyle: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '8px',
  background: '#030712',
  color: GOLD,
  border: '1px solid #4b5563',
  borderRadius: '8px',
  padding: '10px 14px',
  cursor: 'pointer',
  fontSize: '13px'
};

const labelStyle: CSSProperties = {
  color: '#9ca3af',
  fontSize: '12px',
  marginBottom: '6px'
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(
    'en-GB',
    {
      timeZone: 'Europe/Brussels',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }
  ).format(date);
}

function getFieldLabel(field: string) {
  return FIELD_LABELS[field] ??
    field
      .replace(/_/g, ' ')
      .replace(
        /\b\w/g,
        character => character.toUpperCase()
      );
}

function hasField(
  snapshot: AuditSnapshot,
  field: string
): boolean {
  return snapshot !== null &&
    Object.prototype.hasOwnProperty.call(
      snapshot,
      field
    );
}

// Normalize object key order before comparison.
// Array order is preserved.

function normalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(normalizeValue);
  }

  if (
    value !== null &&
    typeof value === 'object'
  ) {
    const object = value as Record<string, unknown>;

    return Object.fromEntries(
      Object.keys(object)
        .sort()
        .map(key => [
          key,
          normalizeValue(object[key])
        ])
    );
  }

  return value;
}

function valuesEqual(
  oldValue: unknown,
  newValue: unknown
): boolean {
  return JSON.stringify(
    normalizeValue(oldValue)
  ) === JSON.stringify(
    normalizeValue(newValue)
  );
}

function getFieldChanges(
  oldData: AuditSnapshot,
  newData: AuditSnapshot
): FieldChange[] {
  const fields = Array.from(
    new Set([
      ...Object.keys(oldData ?? {}),
      ...Object.keys(newData ?? {})
    ])
  );

  const changes: FieldChange[] = [];

  for (const field of fields) {
    const oldExists = hasField(
      oldData,
      field
    );

    const newExists = hasField(
      newData,
      field
    );

    const oldValue = oldData?.[field];
    const newValue = newData?.[field];

    if (
      oldExists !== newExists ||
      !valuesEqual(oldValue, newValue)
    ) {
      changes.push({
        field,
        oldValue,
        newValue,
        oldExists,
        newExists
      });
    }
  }

  return changes.sort((a, b) => {
    const aMetadata = METADATA_FIELDS.has(a.field);
    const bMetadata = METADATA_FIELDS.has(b.field);

    if (aMetadata !== bMetadata) {
      return aMetadata ? 1 : -1;
    }

    return getFieldLabel(a.field).localeCompare(
      getFieldLabel(b.field),
      'en'
    );
  });
}

function formatValue(
  field: string,
  value: unknown,
  exists: boolean
): string {
  if (!exists) {
    return 'Not present';
  }

  if (value === null) {
    return 'null';
  }

  if (value === undefined) {
    return 'undefined';
  }

  if (typeof value === 'string') {
    if (
      field.endsWith('_at') &&
      !Number.isNaN(new Date(value).getTime())
    ) {
      return formatDate(value);
    }

    return value === ''
      ? 'Empty string'
      : value;
  }

  if (
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }

  return JSON.stringify(value, null, 2) ??
    String(value);
}

function getActionDescription(
  action: AuditAction
): string {
  switch (action) {
    case 'created':
      return 'A new record was created.';

    case 'updated':
      return 'An existing record was modified.';

    case 'published':
      return 'A record was published.';

    case 'unpublished':
      return 'A record was removed from public visibility.';

    case 'deleted':
      return 'An existing record was deleted.';
  }
}

function SnapshotPanel({
  title,
  snapshot
}: {
  title: string;
  snapshot: AuditSnapshot;
}) {
  const [copied, setCopied] =
    useState(false);

  const [copyError, setCopyError] =
    useState<string | null>(null);

  const json = JSON.stringify(
    snapshot,
    null,
    2
  );

  async function copySnapshot() {
    setCopyError(null);

    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
    } catch {
      setCopied(false);
      setCopyError(
        'Unable to copy. Select the JSON manually.'
      );
    }
  }

  return (
    <div
      style={{
        background: '#030712',
        border: '1px solid #374151',
        borderRadius: '10px',
        padding: '16px',
        minWidth: 0
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px'
        }}
      >
        <strong
          style={{
            color: GOLD,
            fontSize: '13px'
          }}
        >
          {title}
        </strong>

        <button
          type="button"
          style={buttonStyle}
          onClick={copySnapshot}
        >
          {copied
            ? <Check size={14} />
            : <Copy size={14} />}

          {copied ? 'Copied' : 'Copy JSON'}
        </button>
      </div>

      {copyError && (
        <p
          role="alert"
          style={{
            color: '#fca5a5',
            fontSize: '12px'
          }}
        >
          {copyError}
        </p>
      )}

      <pre
        style={{
          color: '#d1d5db',
          fontSize: '12px',
          lineHeight: 1.7,
          maxHeight: '420px',
          overflow: 'auto',
          whiteSpace: 'pre-wrap',
          overflowWrap: 'anywhere',
          marginBottom: 0
        }}
      >
        {json}
      </pre>
    </div>
  );
}

export default function AdminAuditLogDetail({
  auditId,
  onClose
}: Props) {
  const [entry, setEntry] =
    useState<AuditLogEntry | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [showMetadata, setShowMetadata] =
    useState(false);

  const [showRawJSON, setShowRawJSON] =
    useState(false);

  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    async function loadEntry() {
      setLoading(true);
      setError(null);
      setEntry(null);

      try {
        const params = new URLSearchParams({
          id: auditId
        });

        const response = await fetch(
          `/api/admin/audit?${params.toString()}`,
          {
            cache: 'no-store',
            signal: controller.signal
          }
        );

        const data = await response.json();

        if (
          !response.ok ||
          data.success !== true ||
          data.mode !== 'detail' ||
          !data.entry ||
          data.entry.id !== auditId
        ) {
          throw new Error(
            data.error ??
            'Audit record could not be loaded.'
          );
        }

        if (active) {
          setEntry(data.entry);
        }
      } catch (error) {
        if (
          active &&
          !controller.signal.aborted
        ) {
          setError(
            error instanceof Error
              ? error.message
              : 'Unable to load audit record.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEntry();

    return () => {
      active = false;
      controller.abort();
    };

  }, [auditId, refreshKey]);

  const currentEntry =
    entry?.id === auditId
      ? entry
      : null;

  const changes = currentEntry
    ? getFieldChanges(
        currentEntry.oldData,
        currentEntry.newData
      )
    : [];

  const metadataChanges = changes.filter(
    change => METADATA_FIELDS.has(change.field)
  );

  const visibleChanges = showMetadata
    ? changes
    : changes.filter(
        change => !METADATA_FIELDS.has(change.field)
      );

  const actionColor = currentEntry
    ? ACTION_COLORS[currentEntry.action]
    : GOLD;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '22px'
      }}
    >
      {/* Header */}

      <section style={panelStyle}>
        <button
          type="button"
          style={buttonStyle}
          onClick={onClose}
        >
          <ArrowLeft size={16} />
          Back to Audit Log
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            marginTop: '22px'
          }}
        >
          <ClipboardList
            color={GOLD}
            size={26}
          />

          <h2
            style={{
              margin: 0,
              fontSize: '22px'
            }}
          >
            Audit Record Details
          </h2>
        </div>

        <p
          style={{
            color: '#9ca3af',
            fontSize: '13px',
            lineHeight: 1.7
          }}
        >
          Review the original and modified
          values of an administrative event.
        </p>
      </section>

      {/* Loading */}

      {loading && (
        <section
          role="status"
          style={{
            ...panelStyle,
            padding: '48px 20px',
            textAlign: 'center'
          }}
        >
          <Loader2
            size={30}
            color={GOLD}
          />

          <p
            style={{
              color: '#9ca3af'
            }}
          >
            Loading audit record...
          </p>
        </section>
      )}

      {/* Error */}

      {!loading && error && (
        <section
          role="alert"
          style={{
            ...panelStyle,
            border: '1px solid #7f1d1d',
            background: '#2b1117',
            color: '#fca5a5'
          }}
        >
          <AlertTriangle size={25} />

          <h3>Unable to load audit record</h3>

          <p>{error}</p>

          <button
            type="button"
            style={buttonStyle}
            onClick={() =>
              setRefreshKey(previous => previous + 1)
            }
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </section>
      )}

      {!loading && !error && currentEntry && (
        <>
          {/* Event information */}

          <section style={panelStyle}>
            <div
              style={{
                color: actionColor,
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '1px'
              }}
            >
              {currentEntry.action.toUpperCase()}
            </div>

            <h2
              style={{
                margin: '12px 0',
                fontSize: '22px',
                overflowWrap: 'anywhere'
              }}
            >
              {currentEntry.recordName}
            </h2>

            <p
              style={{
                color: '#9ca3af',
                fontSize: '13px',
                lineHeight: 1.7
              }}
            >
              {getActionDescription(
                currentEntry.action
              )}
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '22px',
                marginTop: '24px'
              }}
            >
              <div>
                <div style={labelStyle}>
                  Module
                </div>

                <strong>
                  {currentEntry.moduleName}
                </strong>
              </div>

              <div>
                <div style={labelStyle}>
                  Season
                </div>

                <strong>
                  {currentEntry.season ?? 'Unknown'}
                </strong>
              </div>

              <div>
                <div style={labelStyle}>
                  <User size={12} /> Administrator
                </div>

                <strong
                  style={{
                    overflowWrap: 'anywhere'
                  }}
                >
                  {currentEntry.administratorName ??
                    currentEntry.performedBy ??
                    'Unknown actor'}
                </strong>
              </div>

              <div>
                <div style={labelStyle}>
                  <Clock size={12} /> Timestamp
                </div>

                <strong>
                  {formatDate(currentEntry.createdAt)}
                </strong>

                <div style={labelStyle}>
                  Europe/Brussels
                </div>
              </div>
            </div>

            <div
              style={{
                borderTop: '1px solid #374151',
                marginTop: '24px',
                paddingTop: '18px',
                fontSize: '12px',
                lineHeight: 1.9,
                color: '#9ca3af',
                overflowWrap: 'anywhere'
              }}
            >
              <div>
                Audit ID: {currentEntry.id}
              </div>

              <div>
                Record ID: {currentEntry.recordId}
              </div>

              <div>
                Database table: {currentEntry.tableName}
              </div>

              <div>
                Administrator ID:{' '}
                {currentEntry.performedBy ?? 'Unknown'}
              </div>
            </div>
          </section>

          {/* Change summary */}

          <section style={panelStyle}>
            <h3
              style={{
                marginTop: 0,
                color: GOLD
              }}
            >
              Change Summary
            </h3>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '12px'
              }}
            >
              {[
                {
                  label: 'Total Changes',
                  value: changes.length
                },
                {
                  label: 'Record Fields',
                  value:
                    changes.length -
                    metadataChanges.length
                },
                {
                  label: 'System Metadata',
                  value: metadataChanges.length
                }
              ].map(stat => (
                <div
                  key={stat.label}
                  style={{
                    background: '#030712',
                    border: '1px solid #374151',
                    borderRadius: '10px',
                    padding: '16px'
                  }}
                >
                  <div style={labelStyle}>
                    {stat.label}
                  </div>

                  <div
                    style={{
                      fontSize: '26px',
                      fontWeight: 800,
                      color: GOLD
                    }}
                  >
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Changed fields */}

          <section style={panelStyle}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '14px',
                marginBottom: '20px'
              }}
            >
              <h3
                style={{
                  margin: 0
                }}
              >
                Changed Fields
              </h3>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: '#9ca3af',
                  fontSize: '12px'
                }}
              >
                <input
                  type="checkbox"
                  checked={showMetadata}
                  onChange={event =>
                    setShowMetadata(event.target.checked)
                  }
                />

                Show system metadata
              </label>
            </div>

            {visibleChanges.length === 0 && (
              <div
                style={{
                  padding: '30px 16px',
                  border: '1px dashed #374151',
                  borderRadius: '10px',
                  textAlign: 'center',
                  color: '#9ca3af',
                  fontSize: '13px'
                }}
              >
                {changes.length === 0
                  ? 'No field differences were detected.'
                  : 'Only system metadata was changed.'}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '14px'
              }}
            >
              {visibleChanges.map(change => (
                <article
                  key={change.field}
                  style={{
                    background: '#030712',
                    border: '1px solid #374151',
                    borderRadius: '10px',
                    padding: '16px'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px',
                      marginBottom: '14px'
                    }}
                  >
                    <strong>
                      {getFieldLabel(change.field)}
                    </strong>

                    <span
                      style={{
                        fontSize: '11px',
                        color: '#9ca3af'
                      }}
                    >
                      {change.field}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fit, minmax(180px, 1fr))',
                      gap: '12px'
                    }}
                  >
                    <div
                      style={{
                        background: '#2b1117',
                        border: '1px solid #7f1d1d',
                        borderRadius: '8px',
                        padding: '14px',
                        minWidth: 0
                      }}
                    >
                      <div
                        style={{
                          color: '#fca5a5',
                          fontSize: '11px',
                          fontWeight: 700,
                          marginBottom: '10px'
                        }}
                      >
                        PREVIOUS VALUE
                      </div>

                      <pre
                        style={{
                          color: '#fecaca',
                          fontSize: '13px',
                          lineHeight: 1.7,
                          whiteSpace: 'pre-wrap',
                          overflowWrap: 'anywhere',
                          margin: 0
                        }}
                      >
                        {formatValue(
                          change.field,
                          change.oldValue,
                          change.oldExists
                        )}
                      </pre>
                    </div>

                    <div
                      style={{
                        background: '#10251b',
                        border: '1px solid #166534',
                        borderRadius: '8px',
                        padding: '14px',
                        minWidth: 0
                      }}
                    >
                      <div
                        style={{
                          color: '#86efac',
                          fontSize: '11px',
                          fontWeight: 700,
                          marginBottom: '10px'
                        }}
                      >
                        NEW VALUE
                      </div>

                      <pre
                        style={{
                          color: '#bbf7d0',
                          fontSize: '13px',
                          lineHeight: 1.7,
                          whiteSpace: 'pre-wrap',
                          overflowWrap: 'anywhere',
                          margin: 0
                        }}
                      >
                        {formatValue(
                          change.field,
                          change.newValue,
                          change.newExists
                        )}
                      </pre>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {!showMetadata &&
              metadataChanges.length > 0 && (
                <p
                  style={{
                    color: '#9ca3af',
                    fontSize: '12px',
                    marginBottom: 0,
                    marginTop: '18px'
                  }}
                >
                  {metadataChanges.length} system
                  metadata changes are hidden.
                </p>
              )}
          </section>

          {/* Raw JSON */}

          <section style={panelStyle}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <FileCode
                  size={20}
                  color={GOLD}
                />

                <h3
                  style={{
                    margin: 0
                  }}
                >
                  Raw JSON Snapshots
                </h3>
              </div>

              <button
                type="button"
                style={buttonStyle}
                aria-expanded={showRawJSON}
                onClick={() =>
                  setShowRawJSON(previous => !previous)
                }
              >
                {showRawJSON
                  ? 'Hide JSON'
                  : 'Show JSON'}
              </button>
            </div>

            <p
              style={{
                color: '#9ca3af',
                fontSize: '12px',
                lineHeight: 1.7
              }}
            >
              View the complete database snapshots
              recorded before and after the event.
            </p>

            {showRawJSON && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '14px',
                  marginTop: '20px'
                }}
              >
                <SnapshotPanel
                  key={`${currentEntry.id}-old`}
                  title="Previous Data"
                  snapshot={currentEntry.oldData}
                />

                <SnapshotPanel
                  key={`${currentEntry.id}-new`}
                  title="New Data"
                  snapshot={currentEntry.newData}
                />
              </div>
            )}
          </section>

          {/* Read-only information */}

          <section
            style={{
              ...panelStyle,
              background: '#1c1a12',
              border: '1px solid #66521e',
              color: GOLD,
              fontSize: '13px',
              lineHeight: 1.8
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}
            >
              <ShieldCheck size={20} />

              <strong>
                Read-only Audit Record
              </strong>
            </div>

            <p
              style={{
                marginBottom: 0
              }}
            >
              This record was generated automatically
              by the database audit system.
              Its contents cannot be edited or deleted
              through the Admin Center.
            </p>
          </section>
        </>
      )}

      <div>
        <button
          type="button"
          style={buttonStyle}
          onClick={onClose}
        >
          <ArrowLeft size={16} />
          Back to Audit Log
        </button>
      </div>
    </div>
  );
}
