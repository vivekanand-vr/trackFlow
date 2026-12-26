const encode = encodeURIComponent;

export const mailtoUrl = ({ to, subject, body }) =>
  `mailto:${encode(to)}?subject=${encode(subject)}&body=${encode(body)}`;

export const gmailUrl = ({ to, subject, body }) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encode(to)}&su=${encode(subject)}&body=${encode(body)}`;
