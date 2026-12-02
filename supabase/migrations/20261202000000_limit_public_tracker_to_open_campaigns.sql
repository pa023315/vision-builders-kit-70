ALTER POLICY "Approved tracker projects are publicly viewable"
ON public.crowdfunding_tracked_projects
USING (
  effective_classification = 'approved'
  AND ignore_forever = false
  AND raw_payload->'duplicate_of' IS NULL
  AND project_status = 'active'
  AND (
    end_at > now()
    OR (end_at IS NULL AND last_seen_at >= now() - interval '3 days')
  )
);
