ALTER TABLE public.promo_campaigns ADD COLUMN IF NOT EXISTS tenure_months integer;
COMMENT ON COLUMN public.promo_campaigns.tenure_months IS 'Segmento opcional de antigüedad de cuenta: 1, 3, 6, 9 o 12 meses; NULL llega a todos.';
ALTER TABLE public.promo_campaigns ADD CONSTRAINT promo_campaigns_tenure_months_check CHECK (tenure_months IS NULL OR tenure_months IN (1, 3, 6, 9, 12)) NOT VALID;