export default function AdministratorsLoading() {

  return (

    <div

      className="animate-pulse space-y-6"

      aria-busy="true"

      aria-label="Loading administrators"

    >

      <div className="flex flex-col gap-4 sm:flex-row sm:justify-between">

        <div className="space-y-3">

          <div className="h-8 w-52 rounded bg-muted" />

          <div className="h-4 w-72 max-w-full rounded bg-muted" />

          <div className="h-3 w-32 rounded bg-muted" />

        </div>

        <div className="h-10 w-44 rounded-md bg-muted" />

      </div>


      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {
          Array.from(
            {
              length: 4,
            },

            (_, index) => (

              <div

                key={index}

                className="space-y-5 rounded-xl border bg-card p-5"

              >

                <div className="flex items-center justify-between">

                  <div className="h-4 w-28 rounded bg-muted" />

                  <div className="size-10 rounded-lg bg-muted" />

                </div>

                <div className="h-8 w-16 rounded bg-muted" />

                <div className="h-3 w-36 rounded bg-muted" />

              </div>

            )
          )
        }

      </div>


      <div className="space-y-5 rounded-xl border bg-card p-5">

        <div className="h-5 w-40 rounded bg-muted" />

        <div className="h-10 w-full rounded-md bg-muted" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {
            Array.from(
              {
                length: 4,
              },

              (_, index) => (

                <div

                  key={index}

                  className="h-10 rounded-md bg-muted"

                />

              )
            )
          }

        </div>

        <div className="h-10 w-32 rounded-md bg-muted" />

      </div>


      <div className="space-y-4 rounded-xl border bg-card p-5">

        <div className="h-5 w-48 rounded bg-muted" />

        {
          Array.from(
            {
              length: 6,
            },

            (_, index) => (

              <div

                key={index}

                className="flex items-center gap-4 border-b py-4"

              >

                <div className="size-10 shrink-0 rounded-full bg-muted" />

                <div className="flex-1 space-y-2">

                  <div className="h-4 w-40 rounded bg-muted" />

                  <div className="h-3 w-48 max-w-full rounded bg-muted" />

                </div>

                <div className="hidden h-5 w-24 rounded bg-muted md:block" />

                <div className="hidden h-8 w-28 rounded bg-muted lg:block" />

              </div>

            )
          )
        }

      </div>

    </div>

  );

}