'use client';

import {
  useState,
  useEffect,
  useRef
} from 'react';

import type {
  AuditLogEntry
} from '@/lib/admin/audit';

import AdminAuditLogOverview from './AdminAuditLogOverview';
import AdminAuditLogDetail from './AdminAuditLogDetail';

export default function AdminAuditLogManager() {
  const [selectedAuditId, setSelectedAuditId] =
    useState<string | null>(null);

  const detailRef =
    useRef<HTMLDivElement>(null);

  const overviewRef =
    useRef<HTMLDivElement>(null);

  const overviewScrollPosition =
    useRef(0);

  const returningToOverview =
    useRef(false);

  const previousFocus =
    useRef<HTMLElement | null>(null);

  function openAuditRecord(
    entry: AuditLogEntry
  ) {
    overviewScrollPosition.current =
      window.scrollY;

    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    setSelectedAuditId(entry.id);
  }

  function closeAuditRecord() {
    returningToOverview.current = true;
    setSelectedAuditId(null);
  }

  useEffect(() => {
    if (selectedAuditId !== null) {
      detailRef.current?.focus({
        preventScroll: true
      });

      detailRef.current?.scrollIntoView({
        behavior: 'instant',
        block: 'start'
      });

      return;
    }

    if (returningToOverview.current) {
      returningToOverview.current = false;

      window.scrollTo({
        top: overviewScrollPosition.current,
        behavior: 'instant'
      });

      if (
        previousFocus.current &&
        previousFocus.current.isConnected
      ) {
        previousFocus.current.focus({
          preventScroll: true
        });
      } else {
        overviewRef.current?.focus({
          preventScroll: true
        });
      }

      previousFocus.current = null;
    }
  }, [selectedAuditId]);

  return (
    <div
      style={{
        width: '100%',
        minWidth: 0
      }}
    >
      {/* Keep the overview mounted to preserve
          filters, pagination and loaded records. */}

      <div
        ref={overviewRef}
        tabIndex={-1}
        hidden={selectedAuditId !== null}
        style={{
          display:
            selectedAuditId !== null
              ? 'none'
              : 'block',
          outline: 'none'
        }}
      >
        <AdminAuditLogOverview
          onSelectEntry={openAuditRecord}
        />
      </div>

      {/* Display the selected audit record. */}

      {selectedAuditId !== null && (
        <div
          ref={detailRef}
          tabIndex={-1}
          style={{
            outline: 'none',
            scrollMarginTop: '24px'
          }}
        >
          <AdminAuditLogDetail
            key={selectedAuditId}
            auditId={selectedAuditId}
            onClose={closeAuditRecord}
          />
        </div>
      )}
    </div>
  );
}
