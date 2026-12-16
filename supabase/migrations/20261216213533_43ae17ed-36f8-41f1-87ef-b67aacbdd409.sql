CREATE POLICY "Signed-in users can view tool type images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'tool-type-images');