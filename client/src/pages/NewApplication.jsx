import { useNavigate } from 'react-router-dom';
import { createApplication } from '../api/applications';
import ApplicationForm from '../components/ApplicationForm';
import { EMPTY_FORM } from '../utils/validation';

export default function NewApplication() {
  const navigate = useNavigate();

  async function handleSubmit(payload) {
    const created = await createApplication(payload);
    navigate('/', { state: { flash: `Saved ${created.role} at ${created.company}.` } });
  }

  return (
    <>
      <h1>Add application</h1>
      <ApplicationForm
        initialValues={EMPTY_FORM}
        onSubmit={handleSubmit}
        submitLabel="Save application"
      />
    </>
  );
}
