
-- =====================================================
-- NPCMS: SEED NIGERIA'S 36 STATES AND FCT
-- State codes are internal NPCMS identifiers.
-- =====================================================

begin;

insert into public.states (code, name, is_fct)
values
  ('AB', 'Abia', false),
  ('AD', 'Adamawa', false),
  ('AK', 'Akwa Ibom', false),
  ('AN', 'Anambra', false),
  ('BA', 'Bauchi', false),
  ('BY', 'Bayelsa', false),
  ('BE', 'Benue', false),
  ('BO', 'Borno', false),
  ('CR', 'Cross River', false),
  ('DE', 'Delta', false),
  ('EB', 'Ebonyi', false),
  ('ED', 'Edo', false),
  ('EK', 'Ekiti', false),
  ('EN', 'Enugu', false),
  ('GO', 'Gombe', false),
  ('IM', 'Imo', false),
  ('JI', 'Jigawa', false),
  ('KD', 'Kaduna', false),
  ('KN', 'Kano', false),
  ('KT', 'Katsina', false),
  ('KE', 'Kebbi', false),
  ('KO', 'Kogi', false),
  ('KW', 'Kwara', false),
  ('LA', 'Lagos', false),
  ('NA', 'Nasarawa', false),
  ('NI', 'Niger', false),
  ('OG', 'Ogun', false),
  ('ON', 'Ondo', false),
  ('OS', 'Osun', false),
  ('OY', 'Oyo', false),
  ('PL', 'Plateau', false),
  ('RI', 'Rivers', false),
  ('SO', 'Sokoto', false),
  ('TA', 'Taraba', false),
  ('YO', 'Yobe', false),
  ('ZA', 'Zamfara', false),
  ('FCT', 'Federal Capital Territory', true)

on conflict (code) do nothing;

commit;
