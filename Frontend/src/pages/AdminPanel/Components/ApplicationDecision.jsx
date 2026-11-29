import { useState } from 'react';
import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../AdminPanel.module.css';
import useTexts from '../../../language/useTexts';

const decisionTexts = {
  da: {
    sentMessage: 'BESKED TIL ANSØGER',
    message: 'Besked til ansøger',
    placeholder: 'Skriv en begrundelse ved afvisning, eller bed om yderligere oplysninger…',
    missing: 'Skriv hvad der mangler, før du beder om flere oplysninger.',
    saving: 'Gemmer…',
    reject: 'Afvis',
    askMore: 'Bed om oplysninger'
  },
  en: {
    sentMessage: 'MESSAGE TO THE APPLICANT',
    message: 'Message to the applicant',
    placeholder: 'Write a reason for a rejection, or ask for more information…',
    missing: 'Write what is missing before you ask for more information.',
    saving: 'Saving…',
    reject: 'Reject',
    askMore: 'Ask for information'
  }
};

export default function ApplicationDecision({ application, approveLabel, submitting, onDecide }) {
  const [message, setMessage] = useState('');
  const [messageMissing, setMessageMissing] = useState(false);
  const pending = application.status === 'PENDING';
  const texts = useTexts(decisionTexts);

  function requestMoreInformation() {
    if (!message.trim()) {
      setMessageMissing(true);
      return;
    }
    onDecide(application.id, 'MORE_INFORMATION_NEEDED', message);
  }

  if (!pending) {
    return (
      application.adminMessage && (
        <div className={styles.caseSection}>
          <div className={ui.sectionLabel}>{texts.sentMessage}</div>
          <p className={styles.caseValue}>{application.adminMessage}</p>
        </div>
      )
    );
  }

  return (
    <>
      <div className={cx(ui.field, styles.caseSection)}>
        <label htmlFor="applicant-message">{texts.message}</label>
        <textarea
          id="applicant-message"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setMessageMissing(false);
          }}
          placeholder={texts.placeholder}
        />
        {messageMissing && (
          <p className={styles.errorText}>
            {texts.missing}
          </p>
        )}
      </div>

      <div className={styles.decision}>
        <button
          className={cx(ui.btn, ui.btnPrimary, ui.btnSmall)}
          disabled={submitting}
          onClick={() => onDecide(application.id, 'APPROVED', message)}
        >
          {submitting ? texts.saving : approveLabel}
        </button>
        <button
          className={cx(ui.btn, ui.btnOutline, ui.btnSmall)}
          disabled={submitting}
          onClick={() => onDecide(application.id, 'REJECTED', message)}
        >
          {texts.reject}
        </button>
      </div>
      <button
        className={cx(ui.btn, ui.btnOutline, ui.btnSmall, ui.btnBlock, styles.secondaryAction)}
        disabled={submitting}
        onClick={requestMoreInformation}
      >
        {texts.askMore}
      </button>
    </>
  );
}
