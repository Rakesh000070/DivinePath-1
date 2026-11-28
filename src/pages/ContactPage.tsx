import { type FormEvent, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button, LinkButton } from '@/src/components/ui/Button';
import { Card } from '@/src/components/ui/Card';
import { Alert } from '@/src/components/ui/Feedback';
import { FormField, Input, Select, Textarea } from '@/src/components/ui/FormControls';
import { PageContainer, PageHeader } from '@/src/components/ui/Typography';
import { useDocumentTitle } from '@/src/hooks/useDocumentTitle';

interface ContactFormValues {
  name: string;
  email: string;
  topic: string;
  message: string;
}

type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;

const INITIAL_VALUES: ContactFormValues = {
  name: '',
  email: '',
  topic: 'destination-suggestion',
  message: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }

  if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!values.topic) {
    errors.topic = 'Please select a topic for your message.';
  }

  if (values.message.trim().length < 15) {
    errors.message = 'Please include at least 15 characters describing your inquiry.';
  }

  return errors;
}

export function ContactPage() {
  useDocumentTitle('Contact');
  const [values, setValues] = useState<ContactFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<ContactFormErrors>({});
  const [validatedPreview, setValidatedPreview] = useState(false);

  function handleChange(field: keyof ContactFormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setValidatedPreview(false);
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateForm(values);
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length === 0) {
      setValidatedPreview(true);
    }
  }

  function handleReset() {
    setValues(INITIAL_VALUES);
    setErrors({});
    setValidatedPreview(false);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Feedback & Suggestions"
        title="Contact Odisha Explorer AI"
        description="Suggest an Odisha destination, share feedback on the travel guide, or let us know which regional circuits you would like prioritized next."
      />

      <PageContainer className="py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-4">
            <Alert tone="warning" title="Client-side validation preview only">
              Backend email delivery is not configured in this deployment. This form validates your
              inputs locally without transmitting or storing your message.
            </Alert>

            {validatedPreview && (
              <Alert tone="info" title="Form validation passed (preview only)">
                Thank you, {values.name.trim()}. Your fields passed client-side validation. Because
                backend email delivery is not connected yet, your message was not sent.
              </Alert>
            )}

            <Card className="space-y-2">
              <h2 className="font-display text-lg font-semibold text-charcoal">
                Looking for Odisha guides now?
              </h2>
              <p className="text-sm leading-relaxed text-charcoal-muted">
                Browse curated heritage, coastal, wetland, forest, and hill destinations across
                Odisha.
              </p>
              <div className="pt-1">
                <LinkButton to="/destinations" variant="text" size="sm">
                  Explore Destinations
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </LinkButton>
              </div>
            </Card>
          </div>

          <Card className="lg:col-span-8">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="contact-name" label="Full name" required error={errors.name}>
                  <Input
                    id="contact-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    value={values.name}
                    hasError={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    onChange={(event) => handleChange('name', event.target.value)}
                    placeholder="Your name"
                  />
                </FormField>

                <FormField id="contact-email" label="Email address" required error={errors.email}>
                  <Input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={values.email}
                    hasError={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    onChange={(event) => handleChange('email', event.target.value)}
                    placeholder="you@example.com"
                  />
                </FormField>
              </div>

              <FormField id="contact-topic" label="Topic" required error={errors.topic}>
                <Select
                  id="contact-topic"
                  name="topic"
                  value={values.topic}
                  hasError={Boolean(errors.topic)}
                  aria-describedby={errors.topic ? 'contact-topic-error' : undefined}
                  onChange={(event) => handleChange('topic', event.target.value)}
                >
                  <option value="destination-suggestion">Suggest an Odisha destination</option>
                  <option value="itinerary-feedback">Trip planner feature feedback</option>
                  <option value="content-correction">Heritage or regional note update</option>
                  <option value="general">General inquiry</option>
                </Select>
              </FormField>

              <FormField
                id="contact-message"
                label="Message"
                required
                hint="Share the destination, circuit, or feedback you have in mind."
                error={errors.message}
              >
                <Textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  value={values.message}
                  hasError={Boolean(errors.message)}
                  aria-describedby={
                    errors.message ? 'contact-message-error' : 'contact-message-hint'
                  }
                  onChange={(event) => handleChange('message', event.target.value)}
                  placeholder="Tell us about the Odisha region or planning feature you would like to see..."
                />
              </FormField>

              <div className="flex flex-wrap items-center gap-3 border-t border-border-subtle pt-4">
                <Button type="submit" variant="primary" size="md">
                  Validate message preview
                </Button>
                <Button type="button" variant="secondary" size="md" onClick={handleReset}>
                  Clear form
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </PageContainer>
    </div>
  );
}
