import { displayLabelOptions } from '@/lib/displayLabels';
import { useState } from 'react';
import { CURRENCY_CODES, type CurrencyCode, useCurrency } from '@/lib/CurrencyContext';
import {
  Change,
  DateInput,
  Modal,
  ModalFooter,
  FormField,
  SelectInput,
  TextInput,
} from '@/components/ui';
import { PreviewPanel, PreviewRow } from '@/components/finance/PreviewPanel';
import { JointToggleField } from '@/features/partner';
import { DEFAULT_EMOJI, TEXT_FIELD_LIMITS, todayIsoDate } from '@quro/shared';
import type { NewProperty } from '../types';

const PROPERTY_TYPES = [
  'Buy-to-Let',
  'Primary Residence',
  'Investment',
  'Holiday Home',
  'Commercial',
] as const;

type AddPropertyModalProps = {
  onClose: () => void;
  onSave: (p: NewProperty) => void;
};

type PropertyEquityPreviewProps = {
  equity: number;
  appreciation: number;
  currency: CurrencyCode;
  purchasePrice: number;
  fmtNative: (value: number, currency: string, compact?: boolean) => string;
};

function PropertyEquityPreview({
  equity,
  appreciation,
  currency,
  purchasePrice,
  fmtNative,
}: PropertyEquityPreviewProps) {
  return (
    <PreviewPanel>
      <PreviewRow label="Equity">{fmtNative(equity, currency, true)}</PreviewRow>
      {purchasePrice > 0 && (
        <PreviewRow label="Appreciation">
          <Change value={appreciation} format="amount" currency={currency} />
        </PreviewRow>
      )}
    </PreviewPanel>
  );
}

type PropertyFormState = {
  emoji: string;
  address: string;
  propertyType: string;
  currency: CurrencyCode;
  purchasePrice: string;
  purchaseDate: string;
  currentValue: string;
  monthlyRent: string;
  isJoint: boolean;
};

type PropertyFormFieldsProps = {
  form: PropertyFormState;
  errors: Record<string, string>;
  onSet: (field: string, value: string | boolean) => void;
};

function PropertyIdentityFields({ form, errors, onSet }: PropertyFormFieldsProps) {
  return (
    <>
      <div className="flex gap-3">
        <FormField label="Icon" className="w-20 flex-shrink-0">
          <TextInput
            value={form.emoji}
            onChange={(value) => onSet('emoji', value)}
            className="text-center"
            maxLength={2}
          />
        </FormField>
        <FormField label="Address" required error={errors.address} className="flex-1">
          <TextInput
            value={form.address}
            maxLength={TEXT_FIELD_LIMITS.property.address}
            onChange={(value) => onSet('address', value)}
            error={Boolean(errors.address)}
            placeholder="e.g. Keizersgracht 12, Amsterdam"
          />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Property type">
          <SelectInput
            value={form.propertyType}
            onChange={(value) => onSet('propertyType', value)}
            options={displayLabelOptions(PROPERTY_TYPES)}
          />
        </FormField>
        <FormField label="Currency">
          <SelectInput
            value={form.currency}
            onChange={(value) => onSet('currency', value)}
            options={[...CURRENCY_CODES]}
          />
        </FormField>
      </div>
    </>
  );
}

function PropertyValueFields({ form, errors, onSet }: PropertyFormFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Purchase price" required error={errors.purchasePrice}>
          <TextInput
            type="number"
            inputMode="decimal"
            step="0.01"
            value={form.purchasePrice}
            onChange={(value) => onSet('purchasePrice', value)}
            error={Boolean(errors.purchasePrice)}
            placeholder="0.00"
          />
        </FormField>
        <FormField label="Current value" required error={errors.currentValue}>
          <TextInput
            type="number"
            inputMode="decimal"
            step="0.01"
            value={form.currentValue}
            onChange={(value) => onSet('currentValue', value)}
            error={Boolean(errors.currentValue)}
            placeholder="0.00"
          />
        </FormField>
      </div>
      <FormField label="Purchase date" error={errors.purchaseDate}>
        <DateInput
          value={form.purchaseDate}
          error={Boolean(errors.purchaseDate)}
          max={todayIsoDate()}
          onChange={(value) => onSet('purchaseDate', value)}
        />
      </FormField>
      <FormField label="Monthly rent">
        <TextInput
          type="number"
          inputMode="decimal"
          step="0.01"
          value={form.monthlyRent}
          onChange={(value) => onSet('monthlyRent', value)}
          placeholder="0.00"
        />
      </FormField>
    </>
  );
}

function PropertyFormFields({ form, errors, onSet }: PropertyFormFieldsProps) {
  return (
    <>
      <PropertyIdentityFields form={form} errors={errors} onSet={onSet} />
      <PropertyValueFields form={form} errors={errors} onSet={onSet} />
      <JointToggleField
        checked={form.isJoint}
        onChange={(checked) => onSet('isJoint', checked)}
        hint="Also applies to a linked mortgage. Counts 50/50 in both dashboards."
      />
    </>
  );
}

function validatePropertyForm(
  form: PropertyFormState,
  parsed: { purchasePrice: number; currentValue: number },
): Record<string, string> {
  const errs: Record<string, string> = {};
  if (!form.address.trim()) errs.address = 'Required';
  if (!form.purchasePrice || parsed.purchasePrice <= 0) errs.purchasePrice = 'Required';
  if (!form.currentValue || parsed.currentValue <= 0) errs.currentValue = 'Required';
  if (form.purchaseDate > todayIsoDate()) errs.purchaseDate = 'Cannot be in the future';
  return errs;
}

function useAddPropertyForm() {
  const [form, setForm] = useState<PropertyFormState>({
    emoji: DEFAULT_EMOJI.property,
    address: '',
    propertyType: 'Buy-to-Let',
    currency: 'EUR' as CurrencyCode,
    purchasePrice: '',
    purchaseDate: '',
    currentValue: '',
    monthlyRent: '',
    isJoint: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  function set(field: string, value: string | boolean): void {
    setForm((previous) => ({ ...previous, [field]: value }));
    if (errors[field]) {
      setErrors((previous) => {
        const next = { ...previous };
        delete next[field];
        return next;
      });
    }
  }

  const parsed = {
    purchasePrice: parseFloat(form.purchasePrice) || 0,
    currentValue: parseFloat(form.currentValue) || 0,
    monthlyRent: parseFloat(form.monthlyRent) || 0,
  };

  return { form, errors, set, parsed, setErrors };
}

export function AddPropertyModal({ onClose, onSave }: AddPropertyModalProps) {
  const { fmtNative } = useCurrency();
  const { form, errors, set, parsed, setErrors } = useAddPropertyForm();

  function handleSave() {
    const errs = validatePropertyForm(form, parsed);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onSave({
      emoji: form.emoji,
      address: form.address.trim(),
      propertyType: form.propertyType,
      currency: form.currency,
      purchasePrice: parsed.purchasePrice,
      purchaseDate: form.purchaseDate || null,
      currentValue: parsed.currentValue,
      mortgageId: null,
      monthlyRent: parsed.monthlyRent,
      isJoint: form.isJoint,
    });
    onClose();
  }

  return (
    <Modal
      title="Add property"
      subtitle="Track a new property in your portfolio"
      onClose={onClose}
      maxWidth="md"
      scrollable
      footer={<ModalFooter onCancel={onClose} onConfirm={handleSave} confirmLabel="Add property" />}
    >
      <PropertyFormFields form={form} errors={errors} onSet={set} />
      {parsed.currentValue > 0 && (
        <PropertyEquityPreview
          equity={parsed.currentValue}
          appreciation={parsed.currentValue - parsed.purchasePrice}
          currency={form.currency}
          purchasePrice={parsed.purchasePrice}
          fmtNative={fmtNative}
        />
      )}
    </Modal>
  );
}
