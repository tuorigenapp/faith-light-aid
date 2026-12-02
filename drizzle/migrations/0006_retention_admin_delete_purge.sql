GRANT DELETE ON public.cancellation_surveys TO authenticated;
CREATE POLICY "cancellation admin delete" ON public.cancellation_surveys FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.purge_retention_older_180()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer := 0; m integer;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;
  DELETE FROM public.cancellation_surveys WHERE created_at < now() - interval '180 days'; GET DIAGNOSTICS m = ROW_COUNT; n := n + m;
  DELETE FROM public.plan_change_requests WHERE created_at < now() - interval '180 days'; GET DIAGNOSTICS m = ROW_COUNT; n := n + m;
  DELETE FROM public.grace_periods WHERE created_at < now() - interval '180 days' AND status <> 'active'; GET DIAGNOSTICS m = ROW_COUNT; n := n + m;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.purge_retention_older_180() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purge_retention_older_180() TO authenticated;