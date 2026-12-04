import { createContext, useState } from 'react';

// eslint-disable-next-line react-refresh/only-export-components -- context must live beside its provider for this feature module
export const InterviewContext = createContext(null);

/**
 * Interview feature state: the report being viewed, the user's report list,
 * and shared loading/error flags. Authentication itself lives in the zustand
 * auth store — this context only handles interview data.
 */
export const InterviewProvider = ({ children }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [report, setReport] = useState(null);
  const [reports, setReports] = useState([]);

  return (
    <InterviewContext.Provider
      value={{ loading, setLoading, error, setError, report, setReport, reports, setReports }}
    >
      {children}
    </InterviewContext.Provider>
  );
};
